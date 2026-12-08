import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProductStatus } from "@/components/products/ProductStatus";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import type { Product } from "@/types/production";

export function ProductTable({ products }: { products: Product[] }) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
      <div className="hidden border-b border-[var(--factory-border)] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--factory-text-muted)] sm:grid sm:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_5.5rem_2rem] sm:gap-3">
        <span>Produto</span>
        <span>Código</span>
        <span>ERP</span>
        <span>Status</span>
        <span className="sr-only">Abrir</span>
      </div>
      <ul className="divide-y divide-[var(--factory-border)]">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              href={`/app/products/${encodeURIComponent(product.id)}`}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3 transition-colors duration-150 hover:bg-[var(--factory-header)] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_5.5rem_2rem] sm:gap-3 sm:px-4"
            >
              <span className="flex min-w-0 items-center gap-3 sm:col-auto">
                <ProductThumbnail
                  imageUrl={product.imageUrl}
                  alt={product.name}
                  size="sm"
                  className="!size-11 rounded-[8px]"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-[var(--factory-text-primary)]">
                    {product.name}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[var(--factory-text-muted)] sm:hidden">
                    {product.code}
                    {product.externalProductCode
                      ? ` · ERP ${product.externalProductCode}`
                      : ""}
                  </span>
                </span>
              </span>
              <span className="hidden truncate font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)] sm:block">
                {product.code}
              </span>
              <span className="hidden truncate font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)] sm:block">
                {product.externalProductCode ?? "—"}
              </span>
              <span className="hidden sm:block">
                <ProductStatus active={product.active} />
              </span>
              <span className="flex justify-end sm:justify-center">
                <ChevronRight
                  className="size-4 text-[var(--factory-text-muted)]"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
