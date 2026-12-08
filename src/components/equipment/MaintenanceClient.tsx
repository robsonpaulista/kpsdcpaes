"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  List,
  Plus,
  Wrench,
} from "lucide-react";
import { AccessDeniedNote } from "@/components/access/AccessDeniedNote";
import { EquipmentSubnav } from "@/components/equipment/EquipmentSubnav";
import {
  MaintenanceCalendar,
  currentCalendarMonth,
  type CalendarMonth,
} from "@/components/equipment/MaintenanceCalendar";
import {
  MaintenanceAttentionPanel,
  buildAttentionSections,
} from "@/components/equipment/MaintenanceAttentionPanel";
import { MaintenanceDetailPanel } from "@/components/equipment/MaintenanceDetailPanel";
import { MaintenanceForm } from "@/components/equipment/MaintenanceForm";
import { MaintenanceList } from "@/components/equipment/MaintenanceList";
import { Alert, Button, Select } from "@/components/ui";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useEquipmentManagementData } from "@/hooks/useEquipmentManagementData";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb } from "@/lib/firebase/client";
import {
  MAINTENANCE_TYPES,
  isMaintenanceOverdue,
  localDayKey,
  maintenanceTypeLabel,
} from "@/lib/labels/maintenance";
import {
  scheduleMaintenance,
  startMaintenance,
  updateMaintenance,
  type MaintenanceInput,
} from "@/services/equipment-maintenance.service";
import type { MaintenanceType } from "@/types/equipment";

type View = "calendar" | "list";

type FormState =
  | { kind: "new"; date?: string; corrective?: boolean }
  | { kind: "edit"; id: string }
  | null;

export function MaintenanceClient() {
  useCockpitPageTitle(
    "Equipamentos",
    "Gestão e disponibilidade dos ativos industriais",
  );
  const { can, profile } = useFactoryRole();
  const canManage = can("manageEquipment");
  const actor = profile?.email ?? profile?.uid;
  const { data, loading, error, reload } = useEquipmentManagementData();

  const [view, setView] = useState<View>("calendar");
  const [month, setMonth] = useState<CalendarMonth>(currentCalendarMonth);
  const [equipmentFilter, setEquipmentFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<MaintenanceType | "">("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeEquipment = useMemo(
    () => data.equipment.filter((eq) => eq.active),
    [data.equipment],
  );
  const equipmentById = useMemo(
    () => new Map(data.equipment.map((eq) => [eq.id, eq])),
    [data.equipment],
  );
  const equipmentNames = useMemo(
    () => new Map(data.equipment.map((eq) => [eq.id, eq.name])),
    [data.equipment],
  );

  const filtered = useMemo(
    () =>
      data.maintenance.filter(
        (m) =>
          (!equipmentFilter || m.equipmentId === equipmentFilter) &&
          (!typeFilter || m.type === typeFilter),
      ),
    [data.maintenance, equipmentFilter, typeFilter],
  );

  const counts = useMemo(() => {
    const today = localDayKey();
    const week = new Date();
    week.setDate(week.getDate() + 7);
    const weekKey = localDayKey(week);
    const monthPrefix = today.slice(0, 7);
    return {
      overdue: filtered.filter((m) => isMaintenanceOverdue(m, today)).length,
      inProgress: filtered.filter((m) => m.status === "IN_PROGRESS").length,
      upcoming: filtered.filter(
        (m) =>
          m.status === "SCHEDULED" &&
          m.scheduledDate >= today &&
          m.scheduledDate <= weekKey,
      ).length,
      completedMonth: filtered.filter(
        (m) =>
          m.status === "COMPLETED" &&
          m.completedAt &&
          localDayKey(new Date(m.completedAt)).startsWith(monthPrefix),
      ).length,
    };
  }, [filtered]);

  const attention = useMemo(
    () => buildAttentionSections(filtered),
    [filtered],
  );

  const selected = selectedId
    ? (data.maintenance.find((m) => m.id === selectedId) ?? null)
    : null;
  const editing =
    form?.kind === "edit"
      ? (data.maintenance.find((m) => m.id === form.id) ?? null)
      : null;

  function notify(text: string) {
    setActionError(null);
    setMessage(text);
    void reload({ silent: true });
  }

  function fail(text: string) {
    setMessage(null);
    setActionError(text);
  }

  async function handleSubmit(input: MaintenanceInput) {
    setBusy(true);
    setMessage(null);
    setActionError(null);
    try {
      const db = getFirestoreDb();
      if (form?.kind === "edit") {
        await updateMaintenance(db, form.id, input);
        notify("Manutenção atualizada.");
        setSelectedId(form.id);
      } else {
        const created = await scheduleMaintenance(db, input, actor);
        if (form?.corrective) {
          await startMaintenance(db, created.id, actor);
          notify(`Corretiva aberta — ${created.equipmentCode} em MANUTENÇÃO.`);
        } else {
          notify("Manutenção agendada.");
        }
        setSelectedId(created.id);
      }
      setForm(null);
    } catch (err) {
      fail(err instanceof Error ? err.message : "Falha ao salvar");
    } finally {
      setBusy(false);
    }
  }

  const summaryItems = [
    {
      key: "overdue",
      label: "Atrasadas",
      value: counts.overdue,
      icon: AlertTriangle,
      valueClass:
        counts.overdue > 0
          ? "text-[var(--factory-danger)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-danger)]",
    },
    {
      key: "progress",
      label: "Em execução",
      value: counts.inProgress,
      icon: Wrench,
      valueClass: "text-[var(--factory-brand-dark)]",
      iconClass: "text-[var(--factory-brand)]",
    },
    {
      key: "upcoming",
      label: "Próximos 7 dias",
      value: counts.upcoming,
      icon: CalendarDays,
      valueClass: "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-text-secondary)]",
    },
    {
      key: "done",
      label: "Concluídas no mês",
      value: counts.completedMonth,
      icon: CheckCircle2,
      valueClass:
        counts.completedMonth > 0
          ? "text-[var(--factory-success)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-success)]",
    },
  ];

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <EquipmentSubnav />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]">
            <CalendarDays className="size-4" strokeWidth={1.75} aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--factory-text-primary)]">
              Planejamento de manutenções
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">
              Preventivas, corretivas e histórico de serviços
            </p>
          </div>
        </div>
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setForm({ kind: "new", corrective: true })}
            >
              <Wrench className="size-3.5" strokeWidth={1.75} aria-hidden />
              Abrir corretiva
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => setForm({ kind: "new" })}
            >
              <Plus className="size-3.5" strokeWidth={1.75} aria-hidden />
              Agendar
            </Button>
          </div>
        ) : null}
      </div>

      {!canManage ? <AccessDeniedNote action="gerir manutenções" /> : null}

      <section
        aria-label="Resumo de manutenções"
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

      {form ? (
        <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-5">
          <p className="text-sm font-semibold tracking-tight text-[var(--factory-text-primary)]">
            {form.kind === "edit"
              ? "Editar manutenção"
              : form.corrective
                ? "Abrir manutenção corretiva"
                : "Agendar manutenção"}
          </p>
          {form.kind === "new" && form.corrective ? (
            <p className="mt-1 text-xs text-[var(--factory-text-secondary)]">
              A corretiva é aberta para hoje e já iniciada: o equipamento fica em
              MANUTENÇÃO e sai da fila do chão de fábrica até a conclusão.
            </p>
          ) : null}
          <div className="mt-4">
            <MaintenanceForm
              key={
                form.kind === "edit"
                  ? form.id
                  : `new-${form.date ?? ""}-${form.corrective ? "c" : "p"}`
              }
              equipment={activeEquipment}
              maintenance={editing ?? undefined}
              defaultEquipmentId={equipmentFilter || undefined}
              defaultDate={form.kind === "new" ? form.date : undefined}
              defaultType={
                form.kind === "new" && form.corrective ? "CORRECTIVE" : undefined
              }
              submitLabel={
                form.kind === "new" && form.corrective
                  ? "Abrir e iniciar corretiva"
                  : undefined
              }
              busy={busy}
              onSubmit={handleSubmit}
              onCancel={() => setForm(null)}
            />
          </div>
        </section>
      ) : null}

      {selected ? (
        <MaintenanceDetailPanel
          key={`${selected.id}-${selected.status}`}
          maintenance={selected}
          equipment={equipmentById.get(selected.equipmentId)}
          canManage={canManage}
          actor={actor}
          onEdit={() => setForm({ kind: "edit", id: selected.id })}
          onClose={() => setSelectedId(null)}
          onDone={notify}
          onError={fail}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
        <div
          className="inline-flex rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] p-1"
          role="tablist"
          aria-label="Visualização"
        >
          {(
            [
              { id: "calendar" as const, label: "Calendário", icon: CalendarDays },
              { id: "list" as const, label: "Lista e histórico", icon: List },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150 ${
                  active
                    ? "bg-[var(--factory-text-primary)] text-white"
                    : "text-[var(--factory-text-secondary)] hover:text-[var(--factory-text-primary)]"
                }`}
              >
                <Icon className="size-3.5" strokeWidth={1.75} aria-hidden />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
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
            className="w-auto min-w-[10rem]"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as MaintenanceType | "")
            }
            aria-label="Filtrar tipo"
          >
            <option value="">Todos os tipos</option>
            {MAINTENANCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {maintenanceTypeLabel(t)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {loading ? (
        <div
          className="h-72 animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
          aria-busy="true"
        />
      ) : view === "calendar" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(280px,1fr)]">
          <MaintenanceCalendar
            month={month}
            maintenance={filtered}
            selectedId={selectedId}
            onMonthChange={setMonth}
            onSelect={(m) => setSelectedId(m.id)}
            onDayClick={
              canManage
                ? (day) => setForm({ kind: "new", date: day })
                : undefined
            }
          />
          <MaintenanceAttentionPanel
            sections={attention}
            selectedId={selectedId}
            equipmentNames={equipmentNames}
            onSelect={(m) => setSelectedId(m.id)}
          />
        </div>
      ) : (
        <MaintenanceList
          maintenance={filtered}
          selectedId={selectedId}
          onSelect={(m) => setSelectedId(m.id)}
        />
      )}
    </div>
  );
}
