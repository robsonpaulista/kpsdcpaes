import type {
  LotStepRun,
  ProcessRouteStep,
  ProductionLot,
  StepType,
} from "@/types/production";

export type JourneyState = "done" | "current" | "blocked" | "pending";

export type JourneyStage = {
  stepType: StepType;
  /** Posição na rota (1-based). */
  position: number;
  state: JourneyState;
  run?: LotStepRun;
  routeStep?: ProcessRouteStep;
};

/**
 * Jornada do lote SOMENTE com dados reais:
 * - sequência: snapshot da rota gravado no lote na liberação;
 * - sem snapshot: apenas as etapas já registradas;
 * - registros fora do snapshot são mantidos ao final (nada é descartado);
 * - estado de cada etapa vem do registro de execução, nunca da posição.
 */
export function buildJourney(
  lot: ProductionLot,
  runs: LotStepRun[],
): { stages: JourneyStage[]; fromRoute: boolean } {
  const ordered = [...runs].sort((a, b) => a.sequence - b.sequence);
  const runByType = new Map<StepType, LotStepRun>();
  for (const run of ordered) runByType.set(run.stepType, run);

  const route = lot.processRoute?.length
    ? [...lot.processRoute].sort((a, b) => a.sequence - b.sequence)
    : null;

  const types: StepType[] = route
    ? route.map((s) => s.stepType)
    : ordered.map((r) => r.stepType);
  for (const run of ordered) {
    if (!types.includes(run.stepType)) types.push(run.stepType);
  }

  const stages = types.map<JourneyStage>((stepType, index) => {
    const run = runByType.get(stepType);
    const routeStep = route?.find((s) => s.stepType === stepType);
    let state: JourneyState = "pending";
    if (run) {
      if (run.status === "COMPLETED") state = "done";
      else if (
        run.status === "BLOCKED" ||
        (lot.status === "BLOCKED" && lot.currentStep === stepType)
      ) {
        state = "blocked";
      } else if (run.status === "WAITING") state = "pending";
      else state = "current";
    }
    return { stepType, position: index + 1, state, run, routeStep };
  });

  return { stages, fromRoute: route != null };
}

/** Meta da etapa: valor gravado na execução, senão o do snapshot da rota. */
export function stageStandardMinutes(stage: JourneyStage): number | undefined {
  return stage.run?.standardDurationMinutes ?? stage.routeStep?.standardDurationMinutes;
}

export function stageToleranceMinutes(stage: JourneyStage): number | undefined {
  return stage.run?.toleranceMinutes ?? stage.routeStep?.lateToleranceMinutes;
}

/**
 * Desvio do processo em relação à meta — só quando a etapa terminou e ambos
 * os valores foram registrados (nunca preenche com a meta).
 */
export function stageDeviation(
  stage: JourneyStage,
): { minutes: number; overTolerance: boolean } | null {
  const run = stage.run;
  const standard = stageStandardMinutes(stage);
  if (!run || run.status !== "COMPLETED") return null;
  if (run.processDurationMinutes == null || standard == null) return null;
  const minutes = run.processDurationMinutes - standard;
  const tolerance = stageToleranceMinutes(stage) ?? 0;
  return { minutes, overTolerance: minutes > tolerance };
}
