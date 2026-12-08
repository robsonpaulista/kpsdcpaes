"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Monitor, RefreshCw } from "lucide-react";
import {
  DEFAULT_PROCESS_ROUTE,
  getStepDefinition,
  stepTypeLabel,
} from "@/domain/production/process-route";
import { FactoryFlowSummary } from "@/components/factory/FactoryFlowSummary";
import { FactoryLiveIndicator } from "@/components/factory/FactoryLiveIndicator";
import {
  FactoryProcessStation,
} from "@/components/factory/FactoryProcessStation";
import type { LiveLotView } from "@/components/factory/FactoryLiveLotCard";
import { Alert, Button } from "@/components/ui";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { remainingMs } from "@/lib/labels/timing";
import { listOpenStepRuns } from "@/repositories/execution.repository";
import {
  listActiveLots,
  listBlockedLots,
} from "@/repositories/lots.repository";
import { listProducts } from "@/repositories/products.repository";
import { buildProductMaps } from "@/lib/products/product-maps";
import { computeTimingStatus } from "@/services/workflow.service";
import type { LotStepRun, ProductionLot, StepType } from "@/types/production";

function pickActiveStep(
  lotId: string,
  steps: LotStepRun[],
): LotStepRun | undefined {
  const forLot = steps.filter((s) => s.lotId === lotId);
  return (
    forLot.find((s) => s.status === "IN_PROGRESS") ??
    forLot.find((s) => s.status === "READY") ??
    forLot.find((s) => s.status === "BLOCKED")
  );
}

function isRunningStep(step: LotStepRun | undefined): boolean {
  return (
    step?.status === "IN_PROGRESS" &&
    Boolean(step.startedAt) &&
    Boolean(step.expectedFinishAt)
  );
}

function isLateStep(lot: ProductionLot, step: LotStepRun | undefined): boolean {
  if (!isRunningStep(step) || !step?.startedAt || !step.expectedFinishAt) {
    return false;
  }
  const def = getStepDefinition(step.stepType, lot.processRoute);
  const status = computeTimingStatus(
    step.startedAt,
    step.expectedFinishAt,
    step.toleranceMinutes ?? def?.lateToleranceMinutes ?? 0,
  );
  return status === "LATE" || remainingMs(step.expectedFinishAt) < 0;
}

/**
 * Produção · Ao vivo — Fluxo Produtivo Adaptativo.
 */
export function ProductionKanban() {
  useCockpitPageTitle("Produção", "Desempenho e execução industrial");
  const [lots, setLots] = useState<ProductionLot[]>([]);
  const [steps, setSteps] = useState<LotStepRun[]>([]);
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [productImages, setProductImages] = useState<
    Record<string, string | null>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const db = getFirestoreDb();
      const [activeLots, blockedLots, products, openSteps] = await Promise.all([
        listActiveLots(db),
        listBlockedLots(db),
        listProducts(db),
        listOpenStepRuns(db),
      ]);
      const byId = new Map<string, ProductionLot>();
      for (const lot of [...activeLots, ...blockedLots]) {
        byId.set(lot.id, lot);
      }
      setLots([...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setSteps(openSteps);
      const maps = buildProductMaps(products);
      setProductNames(maps.names);
      setProductImages(maps.images);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!opts?.silent) {
        setLots([]);
        setSteps([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  const hasRunning = useMemo(
    () => steps.some((s) => s.status === "IN_PROGRESS" && s.startedAt),
    [steps],
  );

  useEffect(() => {
    if (!hasRunning) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [hasRunning]);

  void tick;

  const viewsByLotId = useMemo(() => {
    const map = new Map<string, LiveLotView>();
    for (const lot of lots) {
      map.set(lot.id, {
        lot,
        productName: productNames[lot.productId] ?? lot.productId,
        imageUrl: productImages[lot.productId],
        step: pickActiveStep(lot.id, steps),
      });
    }
    return map;
  }, [lots, productNames, productImages, steps]);

  const summary = useMemo(() => {
    let running = 0;
    let waiting = 0;
    let late = 0;
    let blocked = 0;

    for (const view of viewsByLotId.values()) {
      if (view.lot.status === "BLOCKED" || view.step?.status === "BLOCKED") {
        blocked += 1;
      }
      if (isRunningStep(view.step)) {
        running += 1;
        if (isLateStep(view.lot, view.step)) late += 1;
      } else if (
        view.lot.status !== "BLOCKED" &&
        view.step?.status !== "BLOCKED"
      ) {
        waiting += 1;
      }
    }

    return {
      active: lots.length,
      running,
      waiting,
      late,
      blocked,
    };
  }, [lots, viewsByLotId]);

  const stations = useMemo(() => {
    return DEFAULT_PROCESS_ROUTE.map((step) => {
      const stationLots = lots
        .filter((lot) => lot.currentStep === step.stepType)
        .map((lot) => viewsByLotId.get(lot.id)!)
        .filter(Boolean);
      return {
        stepType: step.stepType as StepType,
        sequence: step.sequence,
        standardDurationMinutes: step.standardDurationMinutes,
        lots: stationLots,
      };
    });
  }, [lots, viewsByLotId]);

  return (
    <div className="factory-fade-in space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity
              className="size-4 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
            <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
              Fluxo produtivo
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--factory-text-secondary)]">
            Acompanhamento das etapas de produção em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FactoryLiveIndicator />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void load()}
            className="gap-1.5"
          >
            <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden />
            Atualizar
          </Button>
          <Button
            href="/display/production"
            variant="ghost"
            size="sm"
            className="gap-1.5"
          >
            <Monitor className="size-3.5" strokeWidth={1.75} aria-hidden />
            Display TV
          </Button>
        </div>
      </div>

      {loading && lots.length === 0 ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-[72px] animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
          <div className="factory-flow-container">
            <div className="factory-flow-grid">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[220px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
                />
              ))}
            </div>
          </div>
        </div>
      ) : error ? (
        <Alert tone="critical">{error}</Alert>
      ) : (
        <>
          <FactoryFlowSummary counts={summary} />

          {lots.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3">
              <p className="text-sm text-[var(--factory-text-secondary)]">
                Nenhum lote ativo no momento.
              </p>
              <Button href="/app/pcp" variant="ghost" size="sm">
                Ir ao PCP →
              </Button>
            </div>
          ) : null}

          <div className="factory-flow-container">
            <div className="factory-flow-grid">
              {stations.map((station) => (
                <FactoryProcessStation
                  key={station.stepType}
                  sequence={station.sequence}
                  stepType={station.stepType}
                  stepLabel={stepTypeLabel(station.stepType)}
                  standardDurationMinutes={station.standardDurationMinutes}
                  lots={station.lots}
                  tick={tick}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
