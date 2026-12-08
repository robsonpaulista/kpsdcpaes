"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type FactoryModuleNavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

type FactoryModuleNavigationProps = {
  items: ReadonlyArray<FactoryModuleNavItem>;
  activeId: string;
  "aria-label"?: string;
};

/**
 * Navegação secundária horizontal dos módulos (Industrial Premium).
 */
export function FactoryModuleNavigation({
  items,
  activeId,
  "aria-label": ariaLabel = "Navegação do módulo",
}: FactoryModuleNavigationProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="inline-flex max-w-full flex-wrap gap-1 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
      role="tablist"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.id === activeId;
        return (
          <Link
            key={item.id}
            href={item.href}
            role="tab"
            aria-selected={active}
            data-active={active ? "true" : "false"}
            className="factory-module-tab focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            <Icon
              className="factory-module-tab__icon"
              strokeWidth={1.75}
              aria-hidden
            />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
