"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { CriticalBanner } from "@/components/cockpit/home/CriticalBanner";
import { DashboardFooter } from "@/components/cockpit/home/DashboardFooter";
import { EquipmentStatusList } from "@/components/cockpit/home/EquipmentStatusList";
import { FloorCard } from "@/components/cockpit/home/FloorCard";
import { OperationalPulse } from "@/components/cockpit/home/OperationalPulse";
import { ShiftHighlights } from "@/components/cockpit/home/ShiftHighlights";
import { EquipmentStopSheet } from "@/components/equipment/EquipmentStopSheet";
import { FactoryMonitor } from "@/components/equipment/FactoryMonitor/FactoryMonitor";
import type { DashboardSnapshot } from "@/domain/cockpit/dashboard-types";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryMonitorData } from "@/hooks/useFactoryMonitorData";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { getDashboardSnapshot } from "@/services/cockpit-dashboard.service";
import {
  releaseEquipment,
  stopEquipment,
  type StopEquipmentInput,
} from "@/services/equipment-ops.service";
import type { Equipment } from "@/types/equipment";

type HomeView = "planta" | "lista";

const HOME_TABS: ReadonlyArray<{ id: HomeView; label: string }> = [
  { id: "planta", label: "Planta" },
  { id: "lista", label: "Lista" },
];

/**
 * Visão geral — command center.
 * Desktop/telas grandes: abas "Planta" (Monitor Digital 2.5D) e "Lista"
 * (layout executivo original). Mobile/tablet estreito: somente a lista.
 */
export function CockpitHomeClient() {
  useCockpitPageTitle(
    "Visão geral",
    "Monitor digital da fábrica · operação em tempo real",
  );
  const { can, profile } = useFactoryRole();
  const canManage = can("manageEquipment");
  const actor = profile?.email ?? profile?.uid;

  const monitor = useFactoryMonitorData();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [dashError, setDashError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [stopTarget, setStopTarget] = useState<Equipment | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [view, setView] = useState<HomeView>("planta");

  const loadDashboard = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setDashLoading(true);
    setDashError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const next = await getDashboardSnapshot(getFirestoreDb());
      setSnapshot(next);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!opts?.silent) setSnapshot(null);
    } finally {
      setDashLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useFactoryLiveReload(loadDashboard);

  async function handleStop(
    eq: Equipment,
    input: Omit<StopEquipmentInput, "actor">,
  ): Promise<boolean> {
    setBusyId(eq.id);
    setActionError(null);
    setActionMessage(null);
    try {
      await stopEquipment(getFirestoreDb(), eq.id, { ...input, actor });
      setActionMessage(`${eq.code} marcado como PARADO.`);
      await monitor.reload({ silent: true });
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Falha ao parar");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleRelease(eq: Equipment) {
    setBusyId(eq.id);
    setActionError(null);
    setActionMessage(null);
    try {
      await releaseEquipment(getFirestoreDb(), eq.id, { actor });
      setActionMessage(`${eq.code} liberado (DISPONÍVEL).`);
      await monitor.reload({ silent: true });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Falha ao liberar");
    } finally {
      setBusyId(null);
    }
  }

  function findEquipment(id: string): Equipment | undefined {
    return monitor.items.find((e) => e.id === id);
  }

  return (
    <div className="factory-fade-in space-y-5 lg:space-y-6">
      {actionMessage ? (
        <p className="rounded-[12px] border border-[var(--factory-success)]/25 bg-[var(--factory-success-bg)] px-4 py-3 text-sm text-[var(--factory-success)]">
          {actionMessage}
        </p>
      ) : null}
      {actionError || monitor.error ? (
        <p className="rounded-[12px] border border-[var(--factory-danger)]/25 bg-[var(--factory-danger-bg)] px-4 py-3 text-sm text-[var(--factory-danger)]">
          {actionError ?? monitor.error}
        </p>
      ) : null}

      {/* Abas — apenas desktop; no mobile só existe a lista */}
      <div
        role="tablist"
        aria-label="Modo de visualização"
        className="hidden w-fit items-center gap-1 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1 lg:inline-flex"
      >
        {HOME_TABS.map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(tab.id)}
              className={`h-8 rounded-[8px] px-4 text-sm font-semibold transition ${
                active
                  ? "bg-[var(--factory-brand-dark)] text-white shadow-sm"
                  : "text-[var(--factory-text-secondary)] hover:bg-black/[0.04]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Desktop / telas maiores — planta 2.5D */}
      <div className={view === "planta" ? "hidden lg:block" : "hidden"}>
        <Suspense
          fallback={
            <div className="h-[480px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
          }
        >
          <FactoryMonitor
            rows={monitor.rows}
            counts={monitor.counts}
            output={monitor.output}
            damage={monitor.damage}
            flowStages={monitor.flowStages}
            canManage={canManage}
            busyId={busyId}
            loading={monitor.loading}
            onStopRequest={(id) => {
              const eq = findEquipment(id);
              if (eq) setStopTarget(eq);
            }}
            onRelease={(id) => {
              const eq = findEquipment(id);
              if (eq) void handleRelease(eq);
            }}
          />
        </Suspense>

        {snapshot ? (
          <div className="mt-5">
            <DashboardFooter
              updatedAt={snapshot.updatedAt}
              refreshMinutes={snapshot.refreshMinutes}
              sync={snapshot.sync}
            />
          </div>
        ) : null}
      </div>

      {/* Lista — layout executivo original (aba Lista no desktop; padrão no mobile) */}
      <div className={view === "lista" ? "" : "lg:hidden"}>
        {dashLoading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Carregando operação">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[148px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
                />
              ))}
            </div>
            <div className="h-40 animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
          </div>
        ) : dashError ? (
          <p className="rounded-[12px] border border-[var(--factory-danger)]/25 bg-[var(--factory-danger-bg)] px-4 py-3 text-sm text-[var(--factory-danger)]">
            {dashError}
          </p>
        ) : snapshot ? (
          <div className="space-y-5 lg:space-y-6">
            {snapshot.sync.criticalBanner ? (
              <CriticalBanner data={snapshot.sync.criticalBanner} />
            ) : null}

            <OperationalPulse
              kpis={snapshot.kpis}
              shiftLabel={snapshot.shiftLabel}
            />

            <FloorCard
              items={snapshot.floorItems}
              activeLots={snapshot.counts.activeLots}
              equipmentAvailable={snapshot.counts.equipmentAvailable}
            />

            <EquipmentStatusList
              items={snapshot.equipmentItems}
              operating={snapshot.counts.equipmentOperating}
              available={snapshot.counts.equipmentAvailable}
              stopped={snapshot.counts.equipmentStopped}
            />

            <ShiftHighlights highlights={snapshot.highlights} />

            <DashboardFooter
              updatedAt={snapshot.updatedAt}
              refreshMinutes={snapshot.refreshMinutes}
              sync={snapshot.sync}
            />
          </div>
        ) : null}
      </div>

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
