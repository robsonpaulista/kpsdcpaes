"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { Activity, ChartNoAxesCombined, Layers } from "lucide-react";
import {
  FactoryModuleNavigation,
  type FactoryModuleNavItem,
} from "@/components/factory/FactoryModuleNavigation";

const ITEMS: ReadonlyArray<FactoryModuleNavItem> = [
  {
    id: "indicators",
    href: "/app/cockpit/production/overview",
    label: "Indicadores",
    icon: ChartNoAxesCombined,
  },
  {
    id: "live",
    href: "/app/cockpit/production",
    label: "Ao vivo",
    icon: Activity,
    exact: true,
  },
  {
    id: "records",
    href: "/app/cockpit/production/orders",
    label: "Ordens e lotes",
    icon: Layers,
  },
];

function resolveActiveId(pathname: string): string {
  if (
    pathname === "/app/cockpit/production/overview" ||
    pathname.startsWith("/app/cockpit/production/overview/")
  ) {
    return "indicators";
  }
  if (
    pathname.startsWith("/app/cockpit/production/orders") ||
    pathname.startsWith("/app/cockpit/production/lots") ||
    pathname.startsWith("/app/cockpit/production/history")
  ) {
    return "records";
  }
  if (pathname === "/app/cockpit/production") {
    return "live";
  }
  return "live";
}

/**
 * Navegação principal do módulo Produção — 3 abas.
 * Rotas /orders, /lots e /history permanecem ativas sob “Ordens e lotes”.
 */
export function ProductionSubnav() {
  const pathname = usePathname();
  const activeId = useMemo(() => resolveActiveId(pathname), [pathname]);

  return (
    <FactoryModuleNavigation
      items={ITEMS}
      activeId={activeId}
      aria-label="Navegação de Produção"
    />
  );
}
