import Link from "next/link";
import { ArrowRight, Package, TriangleAlert } from "lucide-react";
import { formatDateBr } from "@/lib/format/date";
import { integrationStatusLabel } from "@/lib/labels/production-status";
import type { ProductionOrder } from "@/types/production";
import {
  IntegrationStatusBadge,
  ProductionOrderStatusBadge,
  sentenceCase,
} from "./ProductionOrderStatus";
import "./pcp.css";

export type OrderRow = {
  order: ProductionOrder;
  productName: string;
  imageUrl?: string;
};

const GRID =
  "md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(6.5rem,0.6fr)_minmax(11rem,1fr)_minmax(7.5rem,0.5fr)] md:items-center md:gap-4";

function actionFor(order: ProductionOrder): {
  label: string;
  emphasis: boolean;
} {
  if (order.integrationStatus === "PENDING_VALIDATION") {
    return { label: "Mapear", emphasis: true };
  }
  if (order.productionStatus === "WAITING") {
    return { label: "Liberar", emphasis: false };
  }
  if (order.productionStatus === "COMPLETED") {
    return { label: "Ver conclusão", emphasis: false };
  }
  return { label: "Abrir", emphasis: false };
}

function ProductImage({ url, alt }: { url?: string; alt: string }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={alt}
        loading="lazy"
        className="size-12 shrink-0 rounded-[10px] border border-[var(--factory-border)] object-cover"
      />
    );
  }
  return (
    <span
      className="flex size-12 shrink-0 items-center justify-center rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] text-[var(--factory-text-muted)]"
      aria-hidden
      title="Imagem do produto ainda não disponível"
    >
      <Package className="size-5" strokeWidth={1.5} />
    </span>
  );
}

function OrderLine({ row }: { row: OrderRow }) {
  const { order, productName, imageUrl } = row;
  const needsMapping = order.integrationStatus === "PENDING_VALIDATION";
  const href = `/app/pcp/orders/${encodeURIComponent(order.id)}`;
  const action = actionFor(order);

  return (
    <li
      className={`pcp-row relative border-t border-[var(--factory-border)] px-4 py-3.5 first:border-t-0 sm:px-5 ${GRID}`}
    >
      {/* Ordem / Produto */}
      <div className="flex min-w-0 items-center gap-3.5">
        <ProductImage url={imageUrl} alt={productName} />
        <div className="min-w-0">
          <Link
            href={href}
            className="font-display text-[17px] font-extrabold leading-tight tracking-tight tabular-nums text-[var(--factory-text-primary)] outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-[6px] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[var(--factory-brand)]"
          >
            {order.externalOrderNumber}
          </Link>
          <p className="text-[14px] font-medium leading-snug text-[var(--factory-text-primary)]">
            {productName}
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--factory-text-muted)]">
            Origem: Gestor
            {order.productionDate ? (
              <>
                {" · "}
                <span className="tabular-nums">
                  {formatDateBr(order.productionDate)}
                </span>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {/* Planejado */}
      <div className="mt-2.5 flex items-baseline justify-between gap-2 md:mt-0 md:block">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--factory-text-muted)] md:hidden">
          Planejado
        </span>
        <p className="font-display text-[1.15rem] font-extrabold tracking-tight tabular-nums text-[var(--factory-text-primary)]">
          {order.plannedQuantity != null
            ? `${order.plannedQuantity.toLocaleString("pt-BR")} un.`
            : "—"}
        </p>
      </div>

      {/* Status */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 md:mt-0 md:flex-col md:items-start">
        <ProductionOrderStatusBadge status={order.productionStatus} />
        {order.integrationStatus === "SYNCED" ? (
          <span className="text-[11px] text-[var(--factory-text-muted)]">
            Integração: {sentenceCase(integrationStatusLabel("SYNCED")).toLowerCase()}
          </span>
        ) : (
          <IntegrationStatusBadge status={order.integrationStatus} />
        )}
      </div>

      {/* Ação */}
      <div className="relative z-10 mt-3 md:mt-0 md:text-right">
        <Link
          href={href}
          className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-semibold transition-[background-color,border-color,color] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] md:w-auto ${
            action.emphasis
              ? "bg-[var(--factory-brand-dark)] text-white hover:bg-[color-mix(in_srgb,var(--factory-brand-dark)_88%,black)]"
              : "border border-[color-mix(in_srgb,var(--factory-brand)_55%,var(--factory-border))] bg-transparent text-[var(--factory-brand-dark)] hover:bg-[var(--factory-brand-surface)]"
          }`}
        >
          {action.label}
          <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
        </Link>
      </div>

      {needsMapping ? (
        <p className="mt-3 flex items-start gap-1.5 rounded-[10px] bg-[var(--factory-warning-bg)] px-3 py-2 text-[12px] font-medium leading-snug text-[var(--factory-text-primary)] md:col-span-4">
          <TriangleAlert
            className="mt-px size-3.5 shrink-0 text-[var(--factory-warning)]"
            strokeWidth={2}
            aria-hidden
          />
          Esta OP não pode ser liberada até que o produto seja configurado no
          Factory OS.
        </p>
      ) : null}
    </li>
  );
}

export function ProductionOrdersTable({ rows }: { rows: OrderRow[] }) {
  return (
    <section
      aria-label="Ordens de produção"
      className="pcp-card pcp-enter overflow-hidden"
    >
      <div
        aria-hidden
        className={`hidden border-b border-[var(--factory-border)] bg-[color-mix(in_srgb,var(--factory-neutral-bg)_70%,var(--factory-surface))] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)] ${GRID}`}
      >
        <span>Ordem / Produto</span>
        <span>Planejado</span>
        <span>Status</span>
        <span className="text-right">Ação</span>
      </div>
      <ul>
        {rows.map((row) => (
          <OrderLine key={row.order.id} row={row} />
        ))}
      </ul>
    </section>
  );
}
