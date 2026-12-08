import { EquipmentTypeIcon } from "@/components/factory/EquipmentTypeIcon";
import type { EquipmentType } from "@/types/equipment";

/**
 * Representação visual do equipamento por tipo.
 * Sem assets fotográficos no cadastro — ícone industrial em superfície neutra.
 * Mapeamento centralizado para futura troca por imagens reais.
 */
export function EquipmentVisual({
  type,
  className = "",
}: {
  type: EquipmentType;
  className?: string;
}) {
  return (
    <span
      className={`flex size-[72px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--factory-sidebar)] text-[var(--factory-text-secondary)] sm:size-20 ${className}`}
      aria-hidden
    >
      <EquipmentTypeIcon type={type} className="size-10 sm:size-11" />
    </span>
  );
}
