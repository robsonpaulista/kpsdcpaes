import { stepTypeLabel } from "@/domain/production/process-route";
import type {
  LotStepRun,
  ProductionEvent,
  ProductionLot,
  ProductionOrder,
} from "@/types/production";
import type { QualityIncident } from "@/types/quality";

export type AuditItem = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
};

export type AuditInput = {
  lot: ProductionLot;
  order: ProductionOrder | null;
  steps: LotStepRun[];
  events: ProductionEvent[];
  incidents: QualityIncident[];
  equipmentIds: Set<string>;
};

/**
 * Critérios oficiais de auditoria E2E (Doc 11 §32) — o que o histórico do
 * lote já prova. Integridade de registros ≠ aprovação sanitária/Qualidade.
 */
export function buildAuditItems(input: AuditInput): AuditItem[] {
  const { lot, order, steps, events, incidents, equipmentIds } = input;
  const completedSteps = steps.filter((s) => s.status === "COMPLETED");
  const stepsWithEquipment = steps.filter((s) => s.equipmentId);
  const stepsWithOperator = steps.filter((s) => s.operatorId);
  const totalLoss = steps.reduce((sum, s) => sum + (s.lossQuantity ?? 0), 0);

  return [
    {
      id: "op",
      label: "OP vinculada",
      ok: Boolean(order),
      detail: order
        ? `OP ${order.externalOrderNumber}`
        : "Ordem de produção não encontrada",
    },
    {
      id: "route",
      label: "Rota snapshot",
      ok: Boolean(lot.processRoute?.length),
      detail: lot.processRoute?.length
        ? `${lot.processRoute.length} etapa(s) congeladas na liberação`
        : "Sem snapshot de rota no lote",
    },
    {
      id: "steps",
      label: "Etapas registradas",
      ok: steps.length > 0,
      detail:
        steps.length > 0
          ? `${completedSteps.length}/${steps.length} concluída(s)`
          : "Nenhuma etapa no histórico",
    },
    {
      id: "equipment",
      label: "Equipamentos",
      ok: stepsWithEquipment.length > 0 || equipmentIds.size > 0,
      detail:
        stepsWithEquipment.length > 0
          ? `${stepsWithEquipment.length} etapa(s) com equipamento`
          : "Nenhum equipamento vinculado às etapas",
    },
    {
      id: "operators",
      label: "Operadores",
      ok: stepsWithOperator.length > 0,
      detail:
        stepsWithOperator.length > 0
          ? `${stepsWithOperator.length} etapa(s) com operador`
          : "Operador não registrado nas etapas",
    },
    {
      id: "events",
      label: "Linha do tempo",
      ok: events.length > 0,
      detail:
        events.length > 0
          ? `${events.length} evento(s) de execução`
          : "Sem eventos na timeline",
    },
    {
      id: "losses",
      label: "Perdas (se houver)",
      ok: totalLoss === 0 || steps.some((s) => (s.lossQuantity ?? 0) > 0),
      detail:
        totalLoss > 0
          ? `${totalLoss.toLocaleString("pt-BR")} un. em ${steps.filter((s) => (s.lossQuantity ?? 0) > 0).length} etapa(s)`
          : "Nenhuma perda apontada",
    },
    {
      id: "incidents",
      label: "Ocorrências (se houver)",
      ok:
        incidents.length === 0 ||
        incidents.every((i) => i.status === "RESOLVED" || !i.blocksLot),
      detail:
        incidents.length === 0
          ? "Sem ocorrências"
          : `${incidents.length} ocorrência(s) · ${
              incidents.filter((i) => i.status === "OPEN").length
            } aberta(s)`,
    },
    {
      id: "complete",
      label: "Lote concluído",
      ok: lot.status === "COMPLETED",
      detail:
        lot.status === "COMPLETED"
          ? "Embalagem finalizada — pronto para auditoria"
          : lot.currentStep
            ? `Em ${stepTypeLabel(lot.currentStep)} · ${lot.currentStepStatus ?? "—"}`
            : "Ainda em execução",
    },
  ];
}

export type AuditSummary = {
  items: AuditItem[];
  okCount: number;
  total: number;
  /** Regra existente: todos os critérios, exceto perdas/ocorrências, atendidos. */
  mvpReady: boolean;
};

export function summarizeAudit(input: AuditInput): AuditSummary {
  const items = buildAuditItems(input);
  const okCount = items.filter((i) => i.ok).length;
  const requiredForMvp = items.filter(
    (i) => i.id !== "losses" && i.id !== "incidents",
  );
  return {
    items,
    okCount,
    total: items.length,
    mvpReady: requiredForMvp.every((i) => i.ok),
  };
}
