import type { EquipmentType } from "@/types/equipment";

type EquipmentTypeIconProps = {
  type: EquipmentType;
  className?: string;
};

/**
 * Ícones industriais monocromáticos por tipo de equipamento.
 */
export function EquipmentTypeIcon({
  type,
  className = "size-8",
}: EquipmentTypeIconProps) {
  const common = {
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (type) {
    case "MIXER":
      return (
        <svg {...common}>
          <ellipse cx="16" cy="22" rx="9" ry="4" />
          <path d="M7 22V14c0-5 4-9 9-9s9 4 9 9v8" />
          <path d="M16 5v6M12 14h8M14 11h4" />
        </svg>
      );
    case "MODELER":
      return (
        <svg {...common}>
          <rect x="4" y="10" width="24" height="12" rx="2" />
          <circle cx="10" cy="16" r="3.5" />
          <circle cx="22" cy="16" r="3.5" />
          <path d="M13.5 16h5" />
        </svg>
      );
    case "TRAYING_STATION":
      return (
        <svg {...common}>
          <rect x="5" y="8" width="22" height="4" rx="1" />
          <rect x="5" y="14" width="22" height="4" rx="1" />
          <rect x="5" y="20" width="22" height="4" rx="1" />
        </svg>
      );
    case "PROOFING_CHAMBER":
      return (
        <svg {...common}>
          <rect x="6" y="5" width="20" height="22" rx="2" />
          <path d="M10 5v22M22 5v22" />
          <path d="M6 12h20M6 19h20" />
        </svg>
      );
    case "OVEN":
      return (
        <svg {...common}>
          <rect x="5" y="6" width="22" height="20" rx="2" />
          <rect x="9" y="11" width="14" height="10" rx="1" />
          <path d="M12 6v-2M16 6v-2M20 6v-2" />
        </svg>
      );
    case "COOLING_RACK":
      return (
        <svg {...common}>
          <path d="M7 6v20M25 6v20" />
          <path d="M7 10h18M7 15h18M7 20h18M7 25h18" />
          <path d="M7 6h18" />
        </svg>
      );
    case "PACKAGING_LINE":
      return (
        <svg {...common}>
          <path d="M8 12h16l2 6H6l2-6z" />
          <path d="M8 18v6h16v-6" />
          <path d="M12 18v6M20 18v6" />
          <path d="M16 8v4" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="6" y="8" width="20" height="16" rx="2" />
          <path d="M10 14h12M10 18h8" />
          <circle cx="16" cy="8" r="2" />
        </svg>
      );
  }
}
