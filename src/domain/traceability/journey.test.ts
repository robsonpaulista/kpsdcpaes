import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type {
  LotStepRun,
  ProcessRouteStep,
  ProductionLot,
  StepType,
} from "@/types/production";
import { summarizeAudit } from "./audit";
import { buildJourney, stageDeviation } from "./journey";

const NOW = "2026-12-06T10:00:00.000Z";

function lot(overrides: Partial<ProductionLot> = {}): ProductionLot {
  return {
    id: "lot_1",
    lotCode: "HB26120207",
    productionOrderId: "po_1",
    productId: "p_1",
    status: "IN_PROGRESS",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function route(types: StepType[]): ProcessRouteStep[] {
  return types.map((stepType, i) => ({
    stepType,
    sequence: i + 1,
    standardDurationMinutes: 10,
    lateToleranceMinutes: 2,
  }));
}

function run(
  stepType: StepType,
  sequence: number,
  overrides: Partial<LotStepRun> = {},
): LotStepRun {
  return {
    id: `run_${stepType}`,
    lotId: "lot_1",
    stepType,
    sequence,
    status: "COMPLETED",
    timingStatus: "COMPLETED",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe("buildJourney", () => {
  it("segue o snapshot da rota, com qualquer quantidade de etapas", () => {
    const three = buildJourney(
      lot({ processRoute: route(["MIXING", "BAKING", "PACKAGING"]) }),
      [],
    );
    assert.deepEqual(
      three.stages.map((s) => s.stepType),
      ["MIXING", "BAKING", "PACKAGING"],
    );
    assert.ok(three.stages.every((s) => s.state === "pending"));

    const five = buildJourney(
      lot({
        processRoute: route(["WEIGHING", "MIXING", "MODELING", "BAKING", "PACKAGING"]),
      }),
      [],
    );
    assert.equal(five.stages.length, 5);
    assert.equal(five.fromRoute, true);
  });

  it("estado vem do registro de execução", () => {
    const { stages } = buildJourney(
      lot({ processRoute: route(["MIXING", "BAKING", "PACKAGING"]) }),
      [
        run("MIXING", 1),
        run("BAKING", 2, { status: "IN_PROGRESS", timingStatus: "ON_TIME" }),
      ],
    );
    assert.deepEqual(
      stages.map((s) => s.state),
      ["done", "current", "pending"],
    );
  });

  it("lote bloqueado sinaliza a etapa atual como bloqueada", () => {
    const { stages } = buildJourney(
      lot({
        status: "BLOCKED",
        currentStep: "BAKING",
        processRoute: route(["MIXING", "BAKING"]),
      }),
      [run("MIXING", 1), run("BAKING", 2, { status: "READY" })],
    );
    assert.equal(stages[1].state, "blocked");
  });

  it("sem snapshot usa apenas as etapas registradas", () => {
    const { stages, fromRoute } = buildJourney(lot(), [
      run("BAKING", 2),
      run("MIXING", 1),
    ]);
    assert.equal(fromRoute, false);
    assert.deepEqual(
      stages.map((s) => s.stepType),
      ["MIXING", "BAKING"],
    );
  });
});

describe("stageDeviation", () => {
  it("não calcula sem tempo de processo registrado", () => {
    const { stages } = buildJourney(
      lot({ processRoute: route(["MIXING"]) }),
      [run("MIXING", 1)],
    );
    assert.equal(stageDeviation(stages[0]), null);
  });

  it("compara processo com a meta e a tolerância", () => {
    const { stages } = buildJourney(
      lot({ processRoute: route(["MIXING", "BAKING"]) }),
      [
        run("MIXING", 1, { processDurationMinutes: 15 }),
        run("BAKING", 2, { processDurationMinutes: 11 }),
      ],
    );
    assert.deepEqual(stageDeviation(stages[0]), { minutes: 5, overTolerance: true });
    assert.deepEqual(stageDeviation(stages[1]), { minutes: 1, overTolerance: false });
  });
});

describe("summarizeAudit", () => {
  it("mantém os nove critérios oficiais", () => {
    const summary = summarizeAudit({
      lot: lot(),
      order: null,
      steps: [],
      events: [],
      incidents: [],
      equipmentIds: new Set(),
    });
    assert.equal(summary.total, 9);
    assert.deepEqual(
      summary.items.map((i) => i.id),
      ["op", "route", "steps", "equipment", "operators", "events", "losses", "incidents", "complete"],
    );
    assert.equal(summary.mvpReady, false);
  });
});
