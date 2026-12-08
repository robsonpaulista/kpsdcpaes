import Link from "next/link";
import { ArrowLeft, CalendarDays, Link2, Unlink, Boxes } from "lucide-react";
import type { ReactNode } from "react";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { formatDateBr } from "@/lib/format/date";
import { integrationStatusLabel } from "@/lib/labels/production-status";
import type { ProductionOrder } from "@/types/production";
import {
  ProductionOrderStatusBadge,
  integrationStatusTone,
  sentenceCase,
  type OrderTone,
} from "./ProductionOrderStatus";
import "./pcp.css";

export function ProductionOrderHeader({
  order,
  productName,
  imageUrl,
  backHref,
  backLabel,
}: {
  order: ProductionOrder;
  productName: string;
  imageUrl?: string | null;
  backHref: string;
  backLabel: string;
}) {
  return (
    <header className="pcp-enter space-y-3">
      <nav aria-label="Navegação" className="flex items-center gap-2 text-[13px]">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--factory-text-secondary)] transition-colors hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
        >
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
          {backLabel}
        </Link>
        <span className="text-[var(--factory-text-muted)]" aria-hidden>
          /
        </span>
        <span
          aria-current="page"
          className="font-medium text-[var(--factory-text-primary)]"
        >
          Ordem de produção
        </span>
      </nav>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <ProductThumbnail
          imageUrl={imageUrl}
          alt={productName}
          size="lg"
          className="!size-[72px] !rounded-[14px] sm:!size-20"
        />
        <div className="min-w-0 flex-1 border-l border-[var(--factory-border)] pl-5">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--factory-brand-dark)]">
            OP <span className="tabular-nums">{order.externalOrderNumber}</span>
          </p>
          <h1 className="font-display text-[1.5rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] sm:text-[1.8rem]">
            {productName}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">
            Origem: Gestor
          </p>
        </div>
        <ProductionOrderStatusBadge status={order.productionStatus} strong />
      </div>
    </header>
  );
}

function SummaryTile({
  icon,
  tone,
  label,
  children,
  index,
}: {
  icon: ReactNode;
  tone: OrderTone;
  label: string;
  children: ReactNode;
  index: number;
}) {
  return (
    <article
      className={`pcp-card pcp-enter flex min-h-[88px] items-center gap-4 px-4 py-3.5 sm:px-5 ${
        index === 1 ? "pcp-enter-1" : index === 2 ? "pcp-enter-2" : ""
      }`}
    >
      <span
        className="pcp-icon-tile size-12 sm:size-[52px]"
        data-tone={tone}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-tight text-[var(--factory-text-secondary)]">
          {label}
        </p>
        {children}
      </div>
    </article>
  );
}

const TONE_TEXT: Record<OrderTone, string> = {
  brand: "text-[var(--factory-brand-dark)]",
  success: "text-[var(--factory-success)]",
  warning: "text-[var(--factory-warning)]",
  danger: "text-[var(--factory-danger)]",
  neutral: "text-[var(--factory-text-primary)]",
};

export function ProductionOrderSummary({ order }: { order: ProductionOrder }) {
  const integrationTone = integrationStatusTone(order.integrationStatus);
  const synced = order.integrationStatus === "SYNCED";

  return (
    <section
      aria-label="Indicadores da ordem"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      <SummaryTile
        index={0}
        tone="brand"
        label="Quantidade planejada"
        icon={<Boxes className="size-6" strokeWidth={1.75} />}
      >
        <p className="font-display text-[1.9rem] font-extrabold leading-none tracking-tight tabular-nums text-[var(--factory-text-primary)]">
          {order.plannedQuantity != null
            ? `${order.plannedQuantity.toLocaleString("pt-BR")} un.`
            : "—"}
        </p>
      </SummaryTile>

      <SummaryTile
        index={1}
        tone="brand"
        label="Data de produção"
        icon={<CalendarDays className="size-6" strokeWidth={1.75} />}
      >
        <p className="font-display text-[1.9rem] font-extrabold leading-none tracking-tight tabular-nums text-[var(--factory-text-primary)]">
          {formatDateBr(order.productionDate)}
        </p>
      </SummaryTile>

      <SummaryTile
        index={2}
        tone={integrationTone}
        label="Integração"
        icon={
          synced ? (
            <Link2 className="size-6" strokeWidth={1.75} />
          ) : (
            <Unlink className="size-6" strokeWidth={1.75} />
          )
        }
      >
        <p
          className={`font-display text-[1.3rem] font-extrabold leading-tight tracking-tight ${TONE_TEXT[integrationTone]}`}
        >
          {sentenceCase(integrationStatusLabel(order.integrationStatus))}
        </p>
      </SummaryTile>
    </section>
  );
}
