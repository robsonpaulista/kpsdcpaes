import Link from "next/link";
import { ChevronRight, Tag } from "lucide-react";
import { ProductStatus } from "@/components/products/ProductStatus";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import type { Product } from "@/types/production";

function productSpecLine(product: Product): string | null {
  const parts: string[] = [];
  if (product.nominalWeight != null) {
    parts.push(`${product.nominalWeight} ${product.unit ?? "g"}`);
  } else if (product.unit) {
    parts.push(product.unit);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function ProductCard({ product }: { product: Product }) {
  const spec = productSpecLine(product);

  return (
    <Link
      href={`/app/products/${encodeURIComponent(product.id)}`}
      className="group flex min-w-0 gap-3.5 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-3 transition-[border-color,background-color] duration-150 hover:border-[var(--factory-brand-light)] hover:bg-[var(--factory-header)]"
    >
      <ProductThumbnail
        imageUrl={product.imageUrl}
        alt={product.name}
        size="lg"
        className="!size-[88px] shrink-0 rounded-[10px] sm:!size-24"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex items-start justify-between gap-2">
          <h3
            className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-tight text-[var(--factory-text-primary)]"
            title={product.name}
          >
            {product.name}
          </h3>
          <ChevronRight
            className="mt-0.5 size-4 shrink-0 text-[var(--factory-text-muted)] transition-colors group-hover:text-[var(--factory-brand-dark)]"
            strokeWidth={1.75}
            aria-hidden
          />
        </div>
        {spec ? (
          <p className="mt-1 text-[12px] text-[var(--factory-text-secondary)]">
            {spec}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {product.externalProductCode ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--factory-text-secondary)]">
              <Tag
                className="size-3 text-[var(--factory-brand)]"
                strokeWidth={1.75}
                aria-hidden
              />
              <span className="font-mono tabular-nums">
                ERP {product.externalProductCode}
              </span>
            </span>
          ) : (
            <span className="text-[11px] text-[var(--factory-text-muted)]">
              Sem código ERP
            </span>
          )}
          <ProductStatus active={product.active} />
        </div>
      </div>
    </Link>
  );
}
