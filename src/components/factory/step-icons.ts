import {
  Blend,
  Flame,
  LayoutGrid,
  Package,
  Scale,
  Shapes,
  Snowflake,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { StepType } from "@/types/production";

/** Ícone representativo de cada etapa produtiva (PCP, Qualidade, etc.). */
export const STEP_ICON: Record<StepType, LucideIcon> = {
  WEIGHING: Scale,
  MIXING: Blend,
  MODELING: Shapes,
  TRAYING: LayoutGrid,
  PROOFING: Timer,
  BAKING: Flame,
  COOLING: Snowflake,
  PACKAGING: Package,
};
