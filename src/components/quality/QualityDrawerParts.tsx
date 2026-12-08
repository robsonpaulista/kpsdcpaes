"use client";

import { AlertTriangle, Check, Clock3, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Textarea } from "@/components/ui";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { lotProductionHref } from "@/lib/links/lots";
import { formatDateTimeBr } from "@/lib/format/date";
import { productionEventLabel } from "@/lib/labels/production-events";
import type { ProductionEvent } from "@/types/production";
import { ProductCell } from "./QualityTableParts";
import "./quality.css";

/** Identificação do produto/lote/OP no topo do painel. */
export function DrawerIdentity({
  imageUrl,
  productName,
  lotCode,
  lotId,
  orderNumber,
  orderId,
  canViewPcp,
  badge,
}: {
  imageUrl?: string;
  productName: string;
  lotCode: string;
  lotId?: string;
  orderNumber?: string;
  orderId?: string;
  canViewPcp: boolean;
  badge?: ReactNode;
}) {
  const linkClass =
    "font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]";
  return (
    <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-background)] p-4">
      <div className="flex items-start justify-between gap-3">
        <ProductCell imageUrl={imageUrl} name={productName} lotCode={lotCode} />
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[var(--factory-text-secondary)]">
        <span>
          OP:{" "}
          {orderNumber && orderId && canViewPcp ? (
            <Link href={`/app/pcp/orders/${encodeURIComponent(orderId)}`} className={linkClass}>
              {orderNumber}
            </Link>
          ) : (
            <span className="font-semibold text-[var(--factory-text-primary)]">
              {orderNumber ?? "—"}
            </span>
          )}
        </span>
        {lotId ? (
          <Link href={lotProductionHref(lotId)} className={linkClass}>
            Ver lote na produção
          </Link>
        ) : null}
      </div>
    </section>
  );
}

export function DrawerFacts({
  items,
}: {
  items: ReadonlyArray<{ label: string; value: ReactNode }>;
}) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[12px] border border-[var(--factory-border)] px-3.5 py-2.5"
        >
          <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--factory-text-muted)]">
            {item.label}
          </dt>
          <dd className="mt-1 text-[14px] font-semibold leading-snug text-[var(--factory-text-primary)]">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DrawerSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-6">
      <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)]">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function DrawerField({
  id,
  label,
  hint,
  error,
  value,
  onChange,
  placeholder,
  disabled,
  required,
  rows = 4,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  rows?: number;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-semibold text-[var(--factory-text-primary)]"
      >
        {label}
        {required ? (
          <span className="text-[var(--factory-danger)]" aria-hidden>
            {" "}
            *
          </span>
        ) : null}
      </label>
      <Textarea
        id={id}
        rows={rows}
        value={value}
        invalid={Boolean(error)}
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="resize-y"
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[12px] font-semibold text-[var(--factory-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] text-[var(--factory-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Decisão explícita de bloquear o lote: nunca marcada por padrão, com
 * transição suave de neutro para alerta e detalhe que só aparece marcado.
 */
export function QualityBlockControl({
  checked,
  onChange,
  disabled,
  lotAlreadyBlocked,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  lotAlreadyBlocked: boolean;
}) {
  if (lotAlreadyBlocked) {
    return (
      <div className="flex items-start gap-3 rounded-[14px] border border-[color-mix(in_srgb,var(--factory-danger)_28%,var(--factory-border))] bg-[var(--factory-danger-bg)] p-4">
        <ShieldAlert
          className="mt-0.5 size-5 shrink-0 text-[var(--factory-danger)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <div>
          <p className="text-[14px] font-semibold text-[var(--factory-text-primary)]">
            Lote já bloqueado
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">
            Este lote já está bloqueado; não é preciso solicitar o bloqueio novamente.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="quality-block rounded-[14px] border p-4"
      data-checked={checked}
      style={{
        borderColor: checked
          ? "color-mix(in srgb, var(--factory-danger) 40%, var(--factory-border))"
          : "var(--factory-border)",
        backgroundColor: checked
          ? "var(--factory-danger-bg)"
          : "var(--factory-background)",
      }}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-[var(--factory-border)] bg-[var(--factory-surface)] text-white transition-colors peer-checked:border-[var(--factory-danger)] peer-checked:bg-[var(--factory-danger)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--factory-brand)]"
        >
          {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
        </span>
        <span>
          <span className="block text-[14px] font-semibold text-[var(--factory-text-primary)]">
            Bloquear lote
          </span>
          <span className="mt-0.5 block text-[13px] text-[var(--factory-text-secondary)]">
            Decisão explícita da qualidade. Registrar a ocorrência não bloqueia o lote por si só.
          </span>
        </span>
      </label>
      <div className="quality-block-detail" aria-hidden={!checked}>
        <div>
          <p className="mt-3 flex items-start gap-2 border-t border-[color-mix(in_srgb,var(--factory-danger)_22%,var(--factory-border))] pt-3 text-[13px] text-[var(--factory-text-primary)]">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-[var(--factory-danger)]"
              strokeWidth={2}
              aria-hidden
            />
            O bloqueio impede novos apontamentos no chão de fábrica para este lote. A
            liberação exige um motivo e fica registrada.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Linha do tempo dos eventos já existentes do lote (sem inventar histórico). */
export function DrawerTimeline({
  events,
  loading,
  error,
}: {
  events: ProductionEvent[] | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <p className="text-[13px] text-[var(--factory-text-muted)]">
        Carregando histórico...
      </p>
    );
  }
  if (error) {
    return (
      <p className="text-[13px] text-[var(--factory-text-muted)]">
        Não foi possível carregar o histórico do lote.
      </p>
    );
  }
  if (!events || events.length === 0) {
    return (
      <p className="text-[13px] text-[var(--factory-text-muted)]">
        Sem eventos registrados para este lote.
      </p>
    );
  }
  return (
    <ol className="space-y-3 border-l border-[var(--factory-border)] pl-4">
      {events.map((ev) => (
        <li key={ev.id} className="relative">
          <span
            aria-hidden
            className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-[var(--factory-surface)] bg-[var(--factory-brand)]"
          />
          <p className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
            {productionEventLabel(ev)}
          </p>
          <p className="flex items-center gap-1 text-[12px] tabular-nums text-[var(--factory-text-muted)]">
            <Clock3 className="size-3" strokeWidth={1.75} aria-hidden />
            {formatDateTimeBr(ev.occurredAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function DrawerError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mb-3 rounded-[10px] border border-[color-mix(in_srgb,var(--factory-danger)_30%,var(--factory-border))] bg-[var(--factory-danger-bg)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--factory-danger)]"
    >
      {message}
    </p>
  );
}

export function DrawerNotice({
  tone,
  children,
}: {
  tone: "warning" | "info";
  children: ReactNode;
}) {
  return (
    <div
      className="mb-4 rounded-[12px] border px-4 py-3 text-[13px] text-[var(--factory-text-primary)]"
      style={{
        borderColor: `color-mix(in srgb, var(--factory-${tone}) 30%, var(--factory-border))`,
        backgroundColor: `var(--factory-${tone}-bg)`,
      }}
    >
      {children}
    </div>
  );
}

export function LotStateBadge({ blocked }: { blocked: boolean }) {
  return blocked ? (
    <OrderBadge tone="danger" label="Lote bloqueado" />
  ) : (
    <OrderBadge tone="neutral" label="Lote sem bloqueio" />
  );
}
