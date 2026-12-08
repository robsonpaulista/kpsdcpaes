"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

const ITEMS: ReadonlyArray<{ href: string; label: string; match: string }> = [
  { href: "/app/cockpit/production/orders", label: "Ordens", match: "/app/cockpit/production/orders" },
  { href: "/app/cockpit/production/lots", label: "Lotes", match: "/app/cockpit/production/lots" },
  { href: "/app/cockpit/production/history", label: "Histórico", match: "/app/cockpit/production/history" },
];

/**
 * Subnavegação de Ordens e lotes — preserva rotas e conteúdos existentes.
 */
export function ProductionRecordsSubnav() {
  const pathname = usePathname();

  const activeHref = useMemo(() => {
    const hit = ITEMS.find(
      (item) =>
        pathname === item.match || pathname.startsWith(`${item.match}/`),
    );
    return hit?.href ?? ITEMS[0]!.href;
  }, [pathname]);

  return (
    <nav
      aria-label="Consultas de ordens e lotes"
      className="inline-flex flex-wrap gap-1 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
      role="tablist"
    >
      {ITEMS.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            role="tab"
            aria-selected={active}
            className={`rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
              active
                ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
                : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
