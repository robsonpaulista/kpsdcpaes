import type { StepType } from "@/types/production";

export type StationAsset = {
  /** PNG/WebP com fundo transparente em /public/images/stations. */
  src: string;
  /** Equipamento representado (texto alternativo). */
  equipment: string;
};

/**
 * Registro central etapa → equipamento ilustrado. Usa o identificador estável
 * da etapa (StepType), nunca o nome exibido. Etapa sem asset cai no ícone.
 */
export const STATION_ASSETS: Partial<Record<StepType, StationAsset>> = {
  WEIGHING: { src: "/images/stations/weighing.webp", equipment: "Balança de pesagem" },
  MIXING: { src: "/images/stations/mixing.webp", equipment: "Amassadeira" },
  MODELING: { src: "/images/stations/modeling.webp", equipment: "Modeladora" },
  TRAYING: { src: "/images/stations/traying.webp", equipment: "Mesa de embandejamento" },
  PROOFING: { src: "/images/stations/proofing.webp", equipment: "Câmara de fermentação" },
  BAKING: { src: "/images/stations/baking.webp", equipment: "Forno industrial" },
  COOLING: { src: "/images/stations/cooling.webp", equipment: "Estante de resfriamento" },
  PACKAGING: { src: "/images/stations/packaging.webp", equipment: "Embaladora" },
};
