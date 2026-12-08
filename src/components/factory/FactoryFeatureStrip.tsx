import {
  ChartNoAxesCombined,
  Factory,
  Monitor,
  type LucideIcon,
} from "lucide-react";

const FEATURES: ReadonlyArray<{
  icon: LucideIcon;
  label: string;
}> = [
  { icon: ChartNoAxesCombined, label: "Gestão industrial" },
  { icon: Factory, label: "Chão de fábrica" },
  { icon: Monitor, label: "Monitoramento" },
];

/**
 * Faixa inferior da Home — informativa, sem navegação.
 */
export function FactoryFeatureStrip() {
  return (
    <ul className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-0">
      {FEATURES.map((item, index) => {
        const Icon = item.icon;
        return (
          <li key={item.label} className="flex items-center gap-3 sm:gap-0">
            {index > 0 ? (
              <span
                aria-hidden
                className="mx-5 hidden h-5 w-px bg-white/20 sm:block"
              />
            ) : null}
            <span className="inline-flex items-center gap-2.5 text-[14px] font-medium text-[#F6F5F2]/90 sm:text-[15px]">
              <Icon
                className="size-[18px] shrink-0 text-[#B99460]"
                strokeWidth={1.75}
                aria-hidden
              />
              {item.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
