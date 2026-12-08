"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CircleStop,
  Clock3,
  Plus,
  Timer,
  Wrench,
} from "lucide-react";
import { AccessDeniedNote } from "@/components/access/AccessDeniedNote";
import { DowntimeList } from "@/components/equipment/DowntimeList";
import { EquipmentPeriodPicker } from "@/components/equipment/EquipmentPeriodPicker";
import { EquipmentSubnav } from "@/components/equipment/EquipmentSubnav";
import { Alert, Button, Input, Select } from "@/components/ui";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useEquipmentManagementData } from "@/hooks/useEquipmentManagementData";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb } from "@/lib/firebase/client";
import {
  DOWNTIME_CATEGORIES,
  downtimeCategoryLabel,
  formatDurationMinutes,
} from "@/lib/labels/maintenance";
import {
  computeEquipmentMetrics,
  equipmentPeriodPreset,
  type EquipmentPeriod,
} from "@/services/equipment-management.service";
import { registerPastDowntime } from "@/services/equipment-ops.service";
import type { DowntimeCategory } from "@/types/equipment";

type PastDraft = {
  equipmentId: string;
  category: DowntimeCategory;
  reason: string;
  resolutionNote: string;
  startedAt: string;
  endedAt: string;
};

const EMPTY_PAST: PastDraft = {
  equipmentId: "",
  category: "MECHANICAL_FAILURE",
  reason: "",
  resolutionNote: "",
  startedAt: "",
  endedAt: "",
};

const labelClass =
  "block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--factory-text-muted)]";

export function DowntimeClient() {
  useCockpitPageTitle(
    "Equipamentos",
    "Gestão e disponibilidade dos ativos industriais",
  );
  const { can, profile } = useFactoryRole();
  const canManage = can("manageEquipment");
  const actor = profile?.email ?? profile?.uid;
  const { data, loading, error, reload } = useEquipmentManagementData();

  const [period, setPeriod] = useState<EquipmentPeriod>(() =>
    equipmentPeriodPreset(30),
  );
  const [equipmentFilter, setEquipmentFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<DowntimeCategory | "">(
    "",
  );
  const [showPastForm, setShowPastForm] = useState<boolean>(false);
  const [past, setPast] = useState<PastDraft>(EMPTY_PAST);
  const [busy, setBusy] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const metrics = useMemo(
    () =>
      computeEquipmentMetrics(data, period, equipmentFilter || undefined),
    [data, period, equipmentFilter],
  );

  const visible = useMemo(
    () =>
      metrics.periodDowntimes.filter(
        (d) => !categoryFilter || d.category === categoryFilter,
      ),
    [metrics.periodDowntimes, categoryFilter],
  );

  function notify(text: string) {
    setActionError(null);
    setMessage(text);
    void reload({ silent: true });
  }

  function fail(text: string) {
    setMessage(null);
    setActionError(text);
  }

  async function handlePastSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await registerPastDowntime(getFirestoreDb(), {
        ...past,
        actor,
      });
      setPast(EMPTY_PAST);
      setShowPastForm(false);
      notify(
        `Parada de ${saved.equipmentCode} registrada (${formatDurationMinutes(saved.durationMinutes)}).`,
      );
    } catch (err) {
      fail(err instanceof Error ? err.message : "Falha ao registrar");
    } finally {
      setBusy(false);
    }
  }

  const summaryItems = [
    {
      key: "count",
      label: "Paradas no período",
      value: String(metrics.downtimeCount),
      icon: CircleStop,
      valueClass: "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-text-secondary)]",
    },
    {
      key: "time",
      label: "Tempo parado",
      value: formatDurationMinutes(metrics.downtimeMinutes),
      icon: Timer,
      valueClass:
        metrics.downtimeMinutes > 0
          ? "text-[var(--factory-warning)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-warning)]",
    },
    {
      key: "mttr",
      label: "MTTR",
      value: formatDurationMinutes(metrics.mttrMinutes),
      icon: Wrench,
      valueClass:
        metrics.mttrMinutes == null
          ? "text-[var(--factory-text-muted)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-brand)]",
    },
    {
      key: "open",
      label: "Em aberto agora",
      value: String(metrics.openDowntimes),
      icon: Clock3,
      valueClass:
        metrics.openDowntimes > 0
          ? "text-[var(--factory-danger)]"
          : "text-[var(--factory-success)]",
      iconClass:
        metrics.openDowntimes > 0
          ? "text-[var(--factory-danger)]"
          : "text-[var(--factory-success)]",
    },
  ];

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <EquipmentSubnav />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--factory-danger)_12%,white)] text-[var(--factory-danger)]">
            <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--factory-text-primary)]">
              Registro de paradas
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">
              Ocorrências e indisponibilidade dos equipamentos
            </p>
          </div>
        </div>
        {canManage ? (
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => setShowPastForm((v) => !v)}
          >
            <Plus className="size-3.5" strokeWidth={1.75} aria-hidden />
            {showPastForm ? "Fechar registro" : "Registrar retroativa"}
          </Button>
        ) : null}
      </div>

      {!canManage ? <AccessDeniedNote action="gerir paradas" /> : null}

      {showPastForm ? (
        <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-5">
          <p className="text-sm font-semibold tracking-tight text-[var(--factory-text-primary)]">
            Registrar parada já encerrada
          </p>
          <p className="mt-1 text-xs text-[var(--factory-text-secondary)]">
            Para paradas que aconteceram sem registro no sistema. Não altera o
            status atual do equipamento.
          </p>
          <form
            onSubmit={handlePastSubmit}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className={labelClass}>
              Equipamento *
              <Select
                className="mt-1.5"
                value={past.equipmentId}
                onChange={(e) =>
                  setPast((p) => ({ ...p, equipmentId: e.target.value }))
                }
                required
              >
                <option value="">Selecione</option>
                {data.equipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} · {eq.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className={labelClass}>
              Categoria *
              <Select
                className="mt-1.5"
                value={past.category}
                onChange={(e) =>
                  setPast((p) => ({
                    ...p,
                    category: e.target.value as DowntimeCategory,
                  }))
                }
              >
                {DOWNTIME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {downtimeCategoryLabel(c)}
                  </option>
                ))}
              </Select>
            </label>
            <label className={labelClass}>
              Início *
              <Input
                type="datetime-local"
                className="mt-1.5"
                value={past.startedAt}
                onChange={(e) =>
                  setPast((p) => ({ ...p, startedAt: e.target.value }))
                }
                required
              />
            </label>
            <label className={labelClass}>
              Fim *
              <Input
                type="datetime-local"
                className="mt-1.5"
                value={past.endedAt}
                onChange={(e) =>
                  setPast((p) => ({ ...p, endedAt: e.target.value }))
                }
                required
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Motivo
              <Input
                className="mt-1.5"
                value={past.reason}
                onChange={(e) =>
                  setPast((p) => ({ ...p, reason: e.target.value }))
                }
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Solução
              <Input
                className="mt-1.5"
                value={past.resolutionNote}
                onChange={(e) =>
                  setPast((p) => ({ ...p, resolutionNote: e.target.value }))
                }
              />
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setShowPastForm(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Salvando…" : "Registrar parada"}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <div className="space-y-3">
        <EquipmentPeriodPicker
          period={period}
          onChange={setPeriod}
          onInvalid={fail}
          loading={loading}
          label="Período"
        />
        <div className="flex flex-wrap gap-2 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3">
          <Select
            className="w-auto min-w-[12rem]"
            value={equipmentFilter}
            onChange={(e) => setEquipmentFilter(e.target.value)}
            aria-label="Filtrar equipamento"
          >
            <option value="">Todos os equipamentos</option>
            {data.equipment.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.code} · {eq.name}
              </option>
            ))}
          </Select>
          <Select
            className="w-auto min-w-[12rem]"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as DowntimeCategory | "")
            }
            aria-label="Filtrar categoria"
          >
            <option value="">Todas as categorias</option>
            {DOWNTIME_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {downtimeCategoryLabel(c)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <section
        aria-label="Resumo de paradas"
        className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
      >
        <ul className="grid grid-cols-2 divide-x divide-y divide-[var(--factory-border)] sm:grid-cols-4 sm:divide-y-0">
          {summaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.key}
                className="flex min-h-[72px] items-center gap-3 px-4 py-3.5"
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
                  <p className="mt-1 truncate text-[12px] text-[var(--factory-text-secondary)]">
                    {item.label}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {message ? <Alert tone="good">{message}</Alert> : null}
      {error || actionError ? (
        <Alert tone="critical">{actionError ?? error}</Alert>
      ) : null}

      <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
        <header className="border-b border-[var(--factory-border)] px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold text-[var(--factory-text-primary)]">
            Histórico de ocorrências
          </h3>
        </header>
        <div className="p-2 sm:p-3">
          {loading ? (
            <div
              className="h-40 animate-pulse rounded-[12px] bg-[var(--factory-neutral-bg)]"
              aria-busy="true"
            />
          ) : (
            <DowntimeList
              downtimes={visible}
              canManage={canManage}
              actor={actor}
              onDone={notify}
              onError={fail}
            />
          )}
        </div>
      </section>
    </div>
  );
}
