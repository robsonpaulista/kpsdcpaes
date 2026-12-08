import Link from "next/link";
import type { ReactNode } from "react";
import { Link2, Scale, Layers } from "lucide-react";
import { ProductStatus } from "@/components/products/ProductStatus";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import type { Product, ProductMapping } from "@/types/production";

type ProductDetailHeaderProps = {
  product: Product;
  mappings: ProductMapping[];
};

function InfoCell({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-sidebar)] px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] text-[var(--factory-text-muted)]">
        {icon}
        {label}
      </div>
      <p className="mt-1 truncate text-[13px] font-semibold text-[var(--factory-text-primary)]">
        {value}
      </p>
    </div>
  );
}

export function ProductDetailHeader({
  product,
  mappings,
}: ProductDetailHeaderProps) {
  const hasCustomRoute = Boolean(product.processRoute?.length);
  const erp = product.externalProductCode ?? "Não cadastrado";
  const weight =
    product.nominalWeight != null
      ? `${product.nominalWeight} ${product.unit ?? "g"}`
      : "Não cadastrado";
  const mappingLabel =
    mappings.length === 0
      ? "Não cadastrado"
      : mappings
          .map((m) => `${m.sourceSystem}:${m.externalProductCode}`)
          .join(" · ");

  return (
    <div className="space-y-3">
      <nav
        aria-label="Breadcrumb"
        className="text-[12px] text-[var(--factory-text-muted)]"
      >
        <Link
          href="/app/products"
          className="transition-colors hover:text-[var(--factory-brand-dark)]"
        >
          Produtos
        </Link>
        <span className="mx-1.5" aria-hidden>
          /
        </span>
        <span className="text-[var(--factory-text-secondary)]">
          Detalhes do produto
        </span>
      </nav>

      <section className="overflow-hidden rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-5">
          <ProductThumbnail
            imageUrl={product.imageUrl}
            alt={product.name}
            size="lg"
            className="!size-28 shrink-0 rounded-[12px] sm:!size-32"
          />

          <div className="min-w-0 flex-1">
            <div className="mb-2">
              <ProductStatus active={product.active} />
            </div>
            <h2 className="font-display text-[clamp(1.25rem,2vw,1.6rem)] font-extrabold tracking-tight text-[var(--factory-text-primary)]">
              {product.name}
            </h2>
            <p className="mt-1 font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)]">
              {product.code}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <InfoCell
                icon={
                  <Layers className="size-3.5" strokeWidth={1.75} aria-hidden />
                }
                label="Código ERP"
                value={erp}
              />
              <InfoCell
                icon={
                  <Scale className="size-3.5" strokeWidth={1.75} aria-hidden />
                }
                label="Peso nominal"
                value={weight}
              />
              <InfoCell
                icon={
                  <Link2 className="size-3.5" strokeWidth={1.75} aria-hidden />
                }
                label="Mapeamento ativo"
                value={mappingLabel}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--factory-border)] px-4 py-3 sm:px-5">
          <p className="text-[12px] font-medium text-[var(--factory-text-secondary)]">
            Rota de produção
          </p>
          <span
            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
              hasCustomRoute
                ? "bg-[var(--factory-info-bg)] text-[var(--factory-info)]"
                : "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
            }`}
          >
            {hasCustomRoute
              ? "Rota personalizada do produto"
              : "Padrão da fábrica"}
          </span>
        </div>
      </section>
    </div>
  );
}
