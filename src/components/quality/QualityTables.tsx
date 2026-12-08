"use client";

import { FileText, PencilLine } from "lucide-react";
import { stepTypeLabel } from "@/domain/production/process-route";
import { formatDateTimeBr } from "@/lib/format/date";
import type { Product, StepType } from "@/types/production";
import type { QualityIncident, QualityLossSignal } from "@/types/quality";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import {
  Cell,
  MetaGroup,
  PendingDot,
  ProductCell,
  QualityRow,
  QualityTableShell,
  StationChip,
} from "./QualityTableParts";
import { shortId, type BlockedLotRow } from "./quality-model";

type Lookups = {
  productsById: Record<string, Product>;
  orderNumbers: Record<string, string>;
};

function productName(l: Lookups, productId: string): string {
  return l.productsById[productId]?.name ?? productId;
}

const muted = "text-[12px] text-[var(--factory-text-secondary)]";
const value = "text-[13px] text-[var(--factory-text-primary)]";

/* ------------------------------------------------------------------ */
/* Fila de análises — perdas apontadas ainda sem ocorrência            */
/* ------------------------------------------------------------------ */

const LOSS_GRID =
  "xl:grid-cols-[5.5rem_minmax(0,1.7fr)_7.5rem_9.5rem_6rem_minmax(0,1.2fr)_7.5rem_1rem]";

export function QualityLossesTable({
  signals,
  lookups,
  selectedId,
  freshIds,
  onSelect,
}: {
  signals: QualityLossSignal[];
  lookups: Lookups;
  selectedId: string | null;
  freshIds: ReadonlySet<string>;
  onSelect: (stepRunId: string) => void;
}) {
  return (
    <QualityTableShell
      label="Apontamentos aguardando análise"
      gridClass={LOSS_GRID}
      headers={[
        "Apontamento",
        "Produto / Lote",
        "OP",
        "Estação",
        "Quantidade",
        "Motivo informado",
        "Data / hora",
        "",
      ]}
    >
      {signals.map((s) => (
        <QualityRow
          key={s.stepRunId}
          gridClass={LOSS_GRID}
          selected={selectedId === s.stepRunId}
          fresh={freshIds.has(s.stepRunId)}
          label={`Analisar apontamento ${shortId(s.stepRunId)} do lote ${s.lotCode}`}
          onClick={() => onSelect(s.stepRunId)}
        >
          <Cell label="Apontamento">
            <span className="flex items-center gap-2">
              <PendingDot />
              <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--factory-text-primary)]">
                {shortId(s.stepRunId)}
              </span>
            </span>
            <span className="block text-[11px] text-[var(--factory-text-muted)]">
              Pendente
            </span>
          </Cell>
          <span className="mt-2 block xl:mt-0">
            <ProductCell
              imageUrl={lookups.productsById[s.productId]?.imageUrl}
              name={productName(lookups, s.productId)}
              lotCode={s.lotCode}
            />
          </span>
          <MetaGroup>
            <Cell label="OP">
              <span className={`${value} tabular-nums`}>
                {lookups.orderNumbers[s.productionOrderId] ?? "—"}
              </span>
            </Cell>
            <Cell label="Estação">
              <StationChip stationId={s.stationId} stepType={s.stepType} />
            </Cell>
            <Cell label="Quantidade perdida">
              <span className="font-display text-[15px] font-extrabold tabular-nums text-[var(--factory-text-primary)]">
                {s.lossQuantity.toLocaleString("pt-BR")} un.
              </span>
            </Cell>
            <Cell label="Motivo informado">
              <span className={value}>{s.lossReason ?? "Não informado"}</span>
            </Cell>
            <Cell label="Data / hora" className="col-span-2 xl:col-span-1">
              <span className={`${muted} tabular-nums`}>
                {formatDateTimeBr(s.finishedAt)}
              </span>
            </Cell>
          </MetaGroup>
        </QualityRow>
      ))}
    </QualityTableShell>
  );
}

/* ------------------------------------------------------------------ */
/* Ocorrências (abertas e histórico)                                   */
/* ------------------------------------------------------------------ */

const INCIDENT_GRID =
  "xl:grid-cols-[6.5rem_minmax(0,1.5fr)_7rem_minmax(0,1.6fr)_8rem_9.5rem_7.5rem_1rem]";

export function incidentStatusBadge(incident: QualityIncident) {
  if (incident.status === "RESOLVED") {
    return <OrderBadge tone="success" label="Resolvida" />;
  }
  return (
    <OrderBadge
      tone={incident.blocksLot ? "danger" : "warning"}
      label={incident.blocksLot ? "Aberta · Bloqueio" : "Aberta"}
    />
  );
}

export function QualityOccurrencesTable({
  incidents,
  lookups,
  blockedLotIds,
  selectedId,
  freshIds,
  onSelect,
  label,
}: {
  incidents: QualityIncident[];
  lookups: Lookups;
  blockedLotIds: ReadonlySet<string>;
  selectedId: string | null;
  freshIds: ReadonlySet<string>;
  onSelect: (incidentId: string) => void;
  label: string;
}) {
  return (
    <QualityTableShell
      label={label}
      gridClass={INCIDENT_GRID}
      headers={[
        "Ocorrência",
        "Produto / Lote",
        "OP",
        "Descrição",
        "Registro",
        "Status",
        "Situação do lote",
        "",
      ]}
    >
      {incidents.map((i) => {
        const fromLoss = Boolean(i.relatedStepRunId);
        const lotBlocked = blockedLotIds.has(i.lotId);
        return (
          <QualityRow
            key={i.id}
            gridClass={INCIDENT_GRID}
            selected={selectedId === i.id}
            fresh={freshIds.has(i.id)}
            label={`Abrir ocorrência ${shortId(i.id)} do lote ${i.lotCode}`}
            onClick={() => onSelect(i.id)}
          >
            <Cell label="Ocorrência">
              <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--factory-text-primary)]">
                {shortId(i.id)}
              </span>
              <span className="flex items-center gap-1 text-[11px] text-[var(--factory-text-muted)]">
                {fromLoss ? (
                  <FileText className="size-3" strokeWidth={1.75} aria-hidden />
                ) : (
                  <PencilLine className="size-3" strokeWidth={1.75} aria-hidden />
                )}
                {fromLoss ? "De apontamento" : "Registro manual"}
              </span>
            </Cell>
            <span className="mt-2 block xl:mt-0">
              <ProductCell
                imageUrl={lookups.productsById[i.productId]?.imageUrl}
                name={productName(lookups, i.productId)}
                lotCode={i.lotCode}
              />
            </span>
            <MetaGroup>
              <Cell label="OP">
                <span className={`${value} tabular-nums`}>
                  {lookups.orderNumbers[i.productionOrderId] ?? "—"}
                </span>
              </Cell>
              <Cell label="Descrição" className="col-span-2 xl:col-span-1">
                <span className={`${value} line-clamp-2`}>{i.description}</span>
                {i.stepType ? (
                  <span className="block text-[11px] text-[var(--factory-text-muted)]">
                    {stepTypeLabel(i.stepType as StepType)}
                  </span>
                ) : null}
              </Cell>
              <Cell label="Registro">
                <span className={`${muted} tabular-nums`}>
                  {formatDateTimeBr(i.createdAt)}
                </span>
              </Cell>
              <Cell label="Status">{incidentStatusBadge(i)}</Cell>
              <Cell label="Situação do lote">
                {lotBlocked ? (
                  <OrderBadge tone="danger" label="Bloqueado" />
                ) : (
                  <span className={muted}>Sem bloqueio</span>
                )}
              </Cell>
            </MetaGroup>
          </QualityRow>
        );
      })}
    </QualityTableShell>
  );
}

/* ------------------------------------------------------------------ */
/* Lotes bloqueados — uma linha por lote                               */
/* ------------------------------------------------------------------ */

const BLOCKED_GRID =
  "xl:grid-cols-[minmax(0,1.6fr)_7rem_9rem_minmax(0,1.4fr)_8rem_7rem_1rem]";

export function QualityBlockedLotsTable({
  rows,
  lookups,
  selectedId,
  freshIds,
  onSelect,
}: {
  rows: BlockedLotRow[];
  lookups: Lookups;
  selectedId: string | null;
  freshIds: ReadonlySet<string>;
  onSelect: (lotId: string) => void;
}) {
  return (
    <QualityTableShell
      label="Lotes bloqueados"
      gridClass={BLOCKED_GRID}
      headers={[
        "Produto / Lote",
        "OP",
        "Etapa atual",
        "Motivo do bloqueio",
        "Bloqueado em",
        "Ocorrências",
        "",
      ]}
    >
      {rows.map(({ lot, blockingIncident, openCount, incidents }) => (
        <QualityRow
          key={lot.id}
          gridClass={BLOCKED_GRID}
          selected={selectedId === lot.id}
          fresh={freshIds.has(lot.id)}
          label={`Abrir lote bloqueado ${lot.lotCode}`}
          onClick={() => onSelect(lot.id)}
        >
          <ProductCell
            imageUrl={lookups.productsById[lot.productId]?.imageUrl}
            name={productName(lookups, lot.productId)}
            lotCode={lot.lotCode}
          />
          <MetaGroup>
            <Cell label="OP">
              <span className={`${value} tabular-nums`}>
                {lookups.orderNumbers[lot.productionOrderId] ?? "—"}
              </span>
            </Cell>
            <Cell label="Etapa atual">
              {lot.currentStep ? (
                <StationChip stepType={lot.currentStep} />
              ) : (
                <span className={muted}>—</span>
              )}
            </Cell>
            <Cell label="Motivo do bloqueio" className="col-span-2 xl:col-span-1">
              <span className={`${value} line-clamp-2`}>
                {blockingIncident?.description ?? "Motivo não registrado"}
              </span>
            </Cell>
            <Cell label="Bloqueado em">
              <span className={`${muted} tabular-nums`}>
                {formatDateTimeBr(blockingIncident?.createdAt ?? lot.updatedAt)}
              </span>
            </Cell>
            <Cell label="Ocorrências">
              <span className={value}>
                {incidents.length === 0
                  ? "—"
                  : `${openCount} aberta${openCount === 1 ? "" : "s"}`}
                {incidents.length > openCount ? (
                  <span className="text-[var(--factory-text-muted)]">
                    {" "}
                    · {incidents.length} no total
                  </span>
                ) : null}
              </span>
            </Cell>
          </MetaGroup>
        </QualityRow>
      ))}
    </QualityTableShell>
  );
}
