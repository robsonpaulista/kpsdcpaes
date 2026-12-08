"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChartNoAxesCombined,
  CircleStop,
  Monitor,
} from "lucide-react";
import {
  FactoryModuleNavigation,
  type FactoryModuleNavItem,
} from "@/components/factory/FactoryModuleNavigation";

const ITEMS: ReadonlyArray<FactoryModuleNavItem> = [
  {
    id: "monitor",
    href: "/app/equipment",
    label: "Monitor operacional",
    icon: Monitor,
    exact: true,
  },
  {
    id: "indicators",
    href: "/app/equipment/overview",
    label: "Indicadores",
    icon: ChartNoAxesCombined,
  },
  {
    id: "maintenance",
    href: "/app/equipment/maintenance",
    label: "Manutenções",
    icon: CalendarDays,
  },
  {
    id: "downtime",
    href: "/app/equipment/downtime",
    label: "Paradas",
    icon: CircleStop,
  },
];

function resolveActiveId(pathname: string): string {
  if (pathname.startsWith("/app/equipment/overview")) return "indicators";
  if (pathname.startsWith("/app/equipment/maintenance")) return "maintenance";
  if (pathname.startsWith("/app/equipment/downtime")) return "downtime";
  if (pathname === "/app/equipment") return "monitor";
  return "";
}

export function EquipmentSubnav() {
  const pathname = usePathname();
  const activeId = useMemo(() => resolveActiveId(pathname), [pathname]);

  return (
    <FactoryModuleNavigation
      items={ITEMS}
      activeId={activeId}
      aria-label="Navegação de Equipamentos"
    />
  );
}
