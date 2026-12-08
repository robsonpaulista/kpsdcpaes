import type { EquipmentType } from "@/types/equipment";
import type { StepType } from "@/types/production";

/** Mapeia etapa produtiva → tipo de equipamento (ícone). */
export function stepTypeToEquipmentType(stepType: StepType): EquipmentType {
  switch (stepType) {
    case "MIXING":
      return "MIXER";
    case "MODELING":
      return "MODELER";
    case "TRAYING":
      return "TRAYING_STATION";
    case "PROOFING":
      return "PROOFING_CHAMBER";
    case "BAKING":
      return "OVEN";
    case "COOLING":
      return "COOLING_RACK";
    case "PACKAGING":
      return "PACKAGING_LINE";
    default:
      return "OTHER";
  }
}
