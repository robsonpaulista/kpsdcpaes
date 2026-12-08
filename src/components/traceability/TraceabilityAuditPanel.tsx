"use client";

import { Check, ChevronDown, CircleAlert } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { summarizeAudit, type AuditInput } from "@/domain/traceability/audit";
import "@/components/pcp/pcp.css";
import "./traceability.css";

const COLLAPSED_ROWS = 5;

export function AuditProgressIndicator({
  ok,
  total,
  ready,
}: {
  ok: number;
  total: number;
  ready: boolean;
}) {
  const size = 92;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? ok / total : 0;
  const color = ready ? "var(--factory-success)" : "var(--factory-brand)";

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${ok} de ${total} critérios atendidos`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--factory-neutral-bg)"
          strokeWidth={stroke}
        />
        <circle
          className="trace-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[1.45rem] font-extrabold leading-none tabular-nums text-[var(--factory-text-primary)]">
          {ok}/{total}
        </span>
        <span className="mt-0.5 text-[10px] font-semibold text-[var(--factory-text-muted)]">
          critérios
        </span>
      </span>
    </div>
  );
}

/**
 * Auditoria de rastreabilidade (Doc 11 §32): integridade dos registros do
 * lote. Mantém os nove critérios oficiais — pendências aparecem primeiro.
 * Não é aprovação sanitária nem liberação da Qualidade.
 */
export function TraceabilityAuditPanel(props: AuditInput) {
  const { lot, order, steps, events, incidents, equipmentIds } = props;
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const summary = useMemo(
    () => summarizeAudit({ lot, order, steps, events, incidents, equipmentIds }),
    [lot, order, steps, events, incidents, equipmentIds],
  );

  const pending = summary.items.filter((i) => !i.ok);
  const ordered = [...pending, ...summary.items.filter((i) => i.ok)];
  const visible = expanded ? ordered : ordered.slice(0, Math.max(COLLAPSED_ROWS, pending.length));
  const hiddenCount = ordered.length - visible.length;

  return (
    <section
      aria-label="Auditoria de rastreabilidade"
      className="pcp-card pcp-enter pcp-enter-1 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
            Auditoria de rastreabilidade
          </h2>
          <p className="text-[12px] text-[var(--factory-text-secondary)]">
            Integridade dos registros do lote.
          </p>
          <div className="mt-2.5">
            <OrderBadge
              tone={summary.mvpReady ? "success" : "warning"}
              label={summary.mvpReady ? "Pronto para validar" : "Incompleto"}
            />
          </div>
          {pending.length > 0 ? (
            <p className="mt-2 text-[12px] text-[var(--factory-text-secondary)]">
              {pending.length === 1 ? "Pendência: " : `${pending.length} pendências: `}
              <span className="font-semibold text-[var(--factory-text-primary)]">
                {pending.map((p) => p.label).join(", ")}
              </span>
            </p>
          ) : null}
        </div>
        <AuditProgressIndicator
          ok={summary.okCount}
          total={summary.total}
          ready={summary.mvpReady}
        />
      </div>

      <ul id={listId} className="mt-4 divide-y divide-[var(--factory-border)] border-t border-[var(--factory-border)]">
        {visible.map((item) => (
          <li key={item.id} className="flex items-start gap-3 py-2.5">
            <span
              aria-hidden
              className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] ${
                item.ok
                  ? "bg-[var(--factory-success)] text-white"
                  : "bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]"
              }`}
            >
              {item.ok ? (
                <Check className="size-3.5" strokeWidth={3} />
              ) : (
                <CircleAlert className="size-3.5" strokeWidth={2.5} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
                {item.label}
              </p>
              <p className="text-[12px] text-[var(--factory-text-secondary)]">{item.detail}</p>
            </div>
            <span
              className="shrink-0 text-[12px] font-semibold"
              style={{
                color: item.ok ? "var(--factory-success)" : "var(--factory-warning)",
              }}
            >
              {item.ok ? "Atendido" : "Pendente"}
            </span>
          </li>
        ))}
      </ul>

      {hiddenCount > 0 || expanded ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls={listId}
          className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
        >
          {expanded
            ? "Mostrar resumo"
            : `Consultar auditoria completa (${summary.total} critérios)`}
          <ChevronDown
            className={`size-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      ) : null}

      <p className="mt-3 border-t border-[var(--factory-border)] pt-3 text-[11px] leading-snug text-[var(--factory-text-muted)]">
        Avalia a integridade dos registros de rastreabilidade. Não substitui a aprovação
        sanitária nem a liberação da Qualidade.
      </p>
    </section>
  );
}
