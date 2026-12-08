"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  CircleStop,
  Layers,
  Settings2,
} from "lucide-react";
import { AccessDeniedNote } from "@/components/access/AccessDeniedNote";
import { EquipmentStatusPill } from "@/components/equipment/EquipmentStatusPill";
import { EquipmentStopSheet } from "@/components/equipment/EquipmentStopSheet";
import { EquipmentSubnav } from "@/components/equipment/EquipmentSubnav";
import { EquipmentVisual } from "@/components/equipment/EquipmentVisual";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { Alert, Button, EmptyState } from "@/components/ui";
import { getStepDefinition, stepTypeLabel } from "@/domain/production/process-route";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  downtimeCategoryLabel,
  isMaintenanceOverdue,
} from "@/lib/labels/maintenance";
import {
  formatDurationClock,
  remainingMs,
} from "@/lib/labels/timing";
import { buildProductMaps } from "@/lib/products/product-maps";
import { listOpenStepRuns } from "@/repositories/execution.repository";
import { listEquipment } from "@/repositories/equipment.repository";
import { listMaintenance } from "@/repositories/equipment-maintenance.repository";
import { listActiveLots } from "@/repositories/lots.repository";
import { listProductionOrders } from "@/repositories/orders.repository";
import { listProducts } from "@/repositories/products.repository";
import { nextMaintenanceByEquipment } from "@/services/equipment-management.service";
import {
  releaseEquipment,
  stopEquipment,
  type StopEquipmentInput,
} from "@/services/equipment-ops.service";
import { computeTimingStatus } from "@/services/workflow.service";
import type { Equipment, EquipmentMaintenance } from "@/types/equipment";
import type { StepType, TimingStatus } from "@/types/production";

type Filter = "all" | "operating" | "stopped" | "available";

type EquipmentRun = {
  lotId: string;
  lotCode: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  plannedQuantity: number | null;
  stepType: StepType;
  stepLabel: string;
  orderNumber: string | null;
  startedAt: string | null;
  expectedFinishAt: string | null;
  timing: TimingStatus | null;
};

function stoppedMinutes(stoppedAt?: string): number | null {
  if (!stoppedAt) return null;
  return Math.max(
    0,
    Math.round((Date.now() - new Date(stoppedAt).getTime()) / 60_000),
  );
}

function formatUnits(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toLocaleString("pt-BR")} un.`;
}

/**
 * Monitor operacional de Equipamentos — grade de cards.
 */
export function EquipmentOpsClient() {
  useCockpitPageTitle(
    "Equipamentos",
    "Gestão e disponibilidade dos ativos industriais",
  );
  const { can, profile } = useFactoryRole();
  const canManage = can("manageEquipment");
  const actor = profile?.email ?? profile?.uid;
  const [items, setItems] = useState<Equipment[]>([]);
  const [runByEquipment, setRunByEquipment] = useState<
    Record<string, EquipmentRun>
  >({});
  const [nextMaintenance, setNextMaintenance] = useState<
    Map<string, EquipmentMaintenance>
  >(() => new Map());
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [stopTarget, setStopTarget] = useState<Equipment | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const db = getFirestoreDb();
      const [equipment, steps, lots, products, orders, maintenance] =
        await Promise.all([
          listEquipment(db),
          listOpenStepRuns(db),
          listActiveLots(db),
          listProducts(db),
          listProductionOrders(db),
          listMaintenance(db),
        ]);
      setItems(equipment.filter((e) => e.active));
      setNextMaintenance(nextMaintenanceByEquipment(maintenance));

      const maps = buildProductMaps(products);
      const lotById = new Map(lots.map((l) => [l.id, l]));
      const orderById = new Map(orders.map((o) => [o.id, o]));

      const runs: Record<string, EquipmentRun> = {};
      for (const step of steps) {
        if (step.status !== "IN_PROGRESS" || !step.equipmentId) continue;
        const lot = lotById.get(step.lotId);
        if (!lot) continue;
        const order = orderById.get(lot.productionOrderId);
        const timing =
          step.startedAt && step.expectedFinishAt
            ? computeTimingStatus(
                step.startedAt,
                step.expectedFinishAt,
                step.toleranceMinutes ??
                  getStepDefinition(step.stepType, lot.processRoute)
                    ?.lateToleranceMinutes ??
                  0,
              )
            : null;

        runs[step.equipmentId] = {
          lotId: lot.id,
          lotCode: lot.lotCode,
          productId: lot.productId,
          productName: maps.names[lot.productId] ?? lot.productId,
          imageUrl: maps.images[lot.productId] ?? null,
          plannedQuantity: lot.plannedQuantity ?? null,
          stepType: step.stepType,
          stepLabel: stepTypeLabel(step.stepType),
          orderNumber: order?.externalOrderNumber ?? null,
          startedAt: step.startedAt ?? null,
          expectedFinishAt: step.expectedFinishAt ?? null,
          timing,
        };
      }
      setRunByEquipment(runs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!opts?.silent) setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1_000);
    return () => window.clearInterval(id);
  }, []);

  void tick;

  const isOperating = useCallback(
    (eq: Equipment) =>
      eq.status === "OPERATING" || Boolean(runByEquipment[eq.id]),
    [runByEquipment],
  );

  const opsBucket = useCallback(
    (eq: Equipment): Filter | "other" => {
      if (isOperating(eq)) return "operating";
      if (
        eq.status === "STOPPED" ||
        eq.status === "MAINTENANCE" ||
        eq.status === "UNAVAILABLE"
      ) {
        return "stopped";
      }
      if (eq.status === "AVAILABLE") return "available";
      return "other";
    },
    [isOperating],
  );

  const counts = useMemo(() => {
    let operating = 0;
    let stopped = 0;
    let available = 0;
    for (const eq of items) {
      const bucket = opsBucket(eq);
      if (bucket === "operating") operating += 1;
      else if (bucket === "stopped") stopped += 1;
      else if (bucket === "available") available += 1;
    }
    return { operating, stopped, available, total: items.length };
  }, [items, opsBucket]);

  const overdueAlerts = useMemo(() => {
    const list: Array<{ equipment: Equipment; maintenance: EquipmentMaintenance }> =
      [];
    for (const eq of items) {
      const m = nextMaintenance.get(eq.id);
      if (m && isMaintenanceOverdue(m)) {
        list.push({ equipment: eq, maintenance: m });
      }
    }
    return list;
  }, [items, nextMaintenance]);

  const visible = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((e) => opsBucket(e) === filter);
  }, [items, filter, opsBucket]);

  async function handleStop(
    eq: Equipment,
    input: Omit<StopEquipmentInput, "actor">,
  ): Promise<boolean> {
    setBusyId(eq.id);
    setMessage(null);
    setError(null);
    try {
      await stopEquipment(getFirestoreDb(), eq.id, { ...input, actor });
      setMessage(`${eq.code} marcado como PARADO.`);
      await load({ silent: true });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao parar");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleRelease(eq: Equipment) {
    setBusyId(eq.id);
    setMessage(null);
    setError(null);
    try {
      await releaseEquipment(getFirestoreDb(), eq.id, { actor });
      setMessage(`${eq.code} liberado (DISPONÍVEL).`);
      await load({ silent: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao liberar");
    } finally {
      setBusyId(null);
    }
  }

  const summaryItems = [
    {
      key: "total" as const,
      label: "Equipamentos",
      value: counts.total,
      icon: Box,
      valueClass: "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-brand)]",
      filter: "all" as Filter,
    },
    {
      key: "operating" as const,
      label: "Operando",
      value: counts.operating,
      icon: Layers,
      valueClass: "text-[var(--factory-brand-dark)]",
      iconClass: "text-[var(--factory-brand)]",
      filter: "operating" as Filter,
    },
    {
      key: "available" as const,
      label: "Disponíveis",
      value: counts.available,
      icon: CheckCircle2,
      valueClass: "text-[var(--factory-success)]",
      iconClass: "text-[var(--factory-success)]",
      filter: "available" as Filter,
    },
    {
      key: "stopped" as const,
      label: "Parados",
      value: counts.stopped,
      icon: CircleStop,
      valueClass:
        counts.stopped > 0
          ? "text-[var(--factory-danger)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-danger)]",
      filter: "stopped" as Filter,
    },
  ];

  return (
    <div className="factory-fade-in factory-equipment-monitor space-y-4 lg:space-y-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <EquipmentSubnav />
        <Button
          href="/app/settings/equipment"
          variant="secondary"
          size="sm"
          className="gap-1.5"
        >
          <Settings2 className="size-3.5" strokeWidth={1.75} aria-hidden />
          Cadastro
        </Button>
      </div>

      <section
        aria-label="Resumo operacional"
        className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
      >
        <ul className="grid grid-cols-2 divide-x divide-y divide-[var(--factory-border)] sm:grid-cols-4 sm:divide-y-0">
          {summaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => setFilter(item.filter)}
                  className="flex min-h-[72px] w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--factory-header)]"
                >
                  <Icon
                    className={`size-4 shrink-0 ${item.iconClass}`}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xl font-extrabold leading-none tabular-nums ${item.valueClass}`}
                    >
                      {item.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--factory-text-secondary)]">
                      {item.label}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {overdueAlerts.length > 0 ? (
        <Link
          href="/app/equipment/maintenance"
          className="flex items-center gap-3 rounded-[12px] border border-[color-mix(in_srgb,var(--factory-warning)_35%,var(--factory-border))] bg-[var(--factory-warning-bg)] px-4 py-3 transition-opacity hover:opacity-90"
        >
          <AlertTriangle
            className="size-4 shrink-0 text-[var(--factory-warning)]"
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[var(--factory-warning)]">
              {overdueAlerts.length} manutenção
              {overdueAlerts.length === 1 ? "" : "ões"} preventiva
              {overdueAlerts.length === 1 ? "" : "s"} atrasada
              {overdueAlerts.length === 1 ? "" : "s"}
            </p>
            <p className="truncate text-[12px] text-[var(--factory-text-secondary)]">
              {overdueAlerts[0]!.equipment.name} ·{" "}
              {overdueAlerts[0]!.maintenance.title}
            </p>
          </div>
          <span className="text-[12px] font-semibold text-[var(--factory-brand-dark)]">
            →
          </span>
        </Link>
      ) : null}

      <div
        className="inline-flex flex-wrap gap-1 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
        role="tablist"
        aria-label="Filtro de equipamentos"
      >
        {(
          [
            { id: "all", label: "Todos", count: counts.total },
            { id: "operating", label: "Operando", count: counts.operating },
            { id: "available", label: "Disponíveis", count: counts.available },
            { id: "stopped", label: "Parados", count: counts.stopped },
          ] as const
        ).map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(item.id)}
              className={`rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                active
                  ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
                  : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
              }`}
            >
              {item.label}{" "}
              <span className="font-mono tabular-nums">{item.count}</span>
            </button>
          );
        })}
      </div>

      {message ? <Alert tone="good">{message}</Alert> : null}
      {error ? <Alert tone="critical">{error}</Alert> : null}
      {!canManage ? (
        <AccessDeniedNote action="parar/liberar equipamentos" />
      ) : null}

      {loading ? (
        <div className="factory-equipment-grid" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-[160px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title="Nenhum equipamento neste filtro"
          detail="Cadastre equipamentos ou mude o filtro."
          action={
            <Button href="/app/settings/equipment">Semear catálogo →</Button>
          }
        />
      ) : (
        <ul className="factory-equipment-grid">
          {visible.map((eq) => {
            const run = runByEquipment[eq.id];
            const mins = stoppedMinutes(eq.stoppedAt);
            const canStop =
              canManage &&
              eq.status !== "STOPPED" &&
              !isOperating(eq) &&
              eq.status !== "MAINTENANCE" &&
              eq.status !== "UNAVAILABLE";
            const inMaintenance = Boolean(eq.currentMaintenanceId);
            const canRelease =
              canManage &&
              !inMaintenance &&
              (eq.status === "STOPPED" ||
                eq.status === "MAINTENANCE" ||
                eq.status === "UNAVAILABLE");
            const upcoming = nextMaintenance.get(eq.id);
            const operating = isOperating(eq);

            let timerLine: string | null = null;
            let timerTone = "text-[var(--factory-text-secondary)]";
            let timerHint = "Tempo restante";
            if (run?.expectedFinishAt) {
              const left = remainingMs(run.expectedFinishAt);
              if (left >= 0) {
                timerLine = formatDurationClock(left);
                timerTone =
                  run.timing === "ATTENTION"
                    ? "text-[var(--factory-warning)]"
                    : "text-[var(--factory-text-primary)]";
              } else {
                timerLine = `+${formatDurationClock(-left)}`;
                timerTone = "text-[var(--factory-danger)]";
                timerHint = "Tempo excedido";
              }
            }

            return (
              <li key={eq.id}>
                <article className="flex h-full min-w-0 flex-col rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-3.5">
                  <div className="flex gap-3">
                    <EquipmentVisual type={eq.type} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[12px] font-semibold tabular-nums text-[var(--factory-text-primary)]">
                            {eq.code}
                          </p>
                          <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--factory-text-primary)]">
                            {eq.name}
                          </p>
                        </div>
                        <EquipmentStatusPill
                          status={eq.status}
                          operating={operating}
                        />
                      </div>

                      {run ? (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <ProductThumbnail
                              imageUrl={run.imageUrl}
                              alt={run.productName}
                              size="sm"
                              className="!size-8 rounded-[6px]"
                            />
                            <p className="min-w-0 truncate text-[12px] font-medium text-[var(--factory-text-primary)]">
                              {run.productName}
                            </p>
                          </div>
                          <p className="font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
                            {run.lotCode}
                            {run.orderNumber ? ` · OP ${run.orderNumber}` : ""}
                            {` · ${run.stepLabel}`}
                          </p>
                          {timerLine ? (
                            <div>
                              <p
                                className={`font-mono text-[1.25rem] font-bold leading-none tabular-nums tracking-tight ${timerTone}`}
                              >
                                {timerLine}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[var(--factory-text-muted)]">
                                {timerHint}
                                {run.plannedQuantity != null
                                  ? ` · ${formatUnits(run.plannedQuantity)}`
                                  : ""}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      ) : eq.status === "AVAILABLE" ? (
                        <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--factory-success)]">
                          <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                          Pronto para produção
                        </p>
                      ) : eq.status === "STOPPED" ||
                        eq.status === "MAINTENANCE" ||
                        eq.status === "UNAVAILABLE" ? (
                        <div className="mt-3 space-y-1">
                          <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--factory-danger)]">
                            <CircleStop className="size-3.5" strokeWidth={1.75} />
                            Equipamento parado
                          </p>
                          {eq.stopCategory || eq.stopReason ? (
                            <p className="text-[11px] text-[var(--factory-text-secondary)]">
                              {eq.stopCategory
                                ? downtimeCategoryLabel(eq.stopCategory)
                                : "Motivo"}
                              {eq.stopReason ? `: ${eq.stopReason}` : ""}
                            </p>
                          ) : null}
                          {mins != null && eq.status === "STOPPED" ? (
                            <p className="font-mono text-[11px] tabular-nums text-[var(--factory-text-muted)]">
                              {mins} min parado
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {upcoming && isMaintenanceOverdue(upcoming) ? (
                        <p className="mt-2 rounded-[8px] bg-[var(--factory-danger-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--factory-danger)]">
                          Manutenção atrasada · {upcoming.title}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap gap-2 border-t border-[var(--factory-border)] pt-3">
                    <Button
                      href={`/app/equipment/${encodeURIComponent(eq.id)}`}
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                    >
                      Ver detalhes
                    </Button>
                    {canStop ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setStopTarget(eq)}
                      >
                        Registrar parada
                      </Button>
                    ) : null}
                    {inMaintenance ? (
                      <Button
                        href="/app/equipment/maintenance"
                        variant="secondary"
                        size="sm"
                      >
                        Consultar manutenção
                      </Button>
                    ) : null}
                    {canRelease ? (
                      <Button
                        size="sm"
                        disabled={busyId === eq.id}
                        onClick={() => void handleRelease(eq)}
                      >
                        Encerrar parada
                      </Button>
                    ) : null}
                    {operating ? (
                      <p className="w-full text-[11px] text-[var(--factory-text-muted)]">
                        Em uso — finalize a etapa no Floor para liberar.
                      </p>
                    ) : null}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <EquipmentStopSheet
        equipment={stopTarget}
        busy={busyId === stopTarget?.id}
        onClose={() => setStopTarget(null)}
        onStop={(input) =>
          stopTarget ? handleStop(stopTarget, input) : Promise.resolve(false)
        }
      />
    </div>
  );
}
