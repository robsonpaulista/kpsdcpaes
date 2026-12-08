"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChartNoAxesColumn, TriangleAlert } from "lucide-react";
import { STEP_ICON } from "@/components/factory/step-icons";
import { stepTypeLabel } from "@/domain/production/process-route";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { stepStatusLabel } from "@/lib/labels/production-status";
import { listStepRunsByLot } from "@/repositories/execution.repository";
import type {
  LotStepRun,
  ProductionLot,
  StepType,
} from "@/types/production";
import { sentenceCase } from "./ProductionOrderStatus";
import "./pcp.css";

type NodeState = "done" | "current" | "blocked" | "pending";

type StepNode = {
  stepType: StepType;
  state: NodeState;
  statusText?: string;
};

const STATE_TEXT: Record<NodeState, string> = {
  done: "concluída",
  current: "etapa atual",
  blocked: "bloqueada",
  pending: "pendente",
};

/**
 * Monta o fluxo SOMENTE com dados reais:
 * - sequência: snapshot da rota gravado no lote na liberação;
 * - sem snapshot: apenas as etapas já registradas (nada é inventado);
 * - estado de cada etapa vem do respectivo registro de execução — nunca
 *   é inferido pela posição da etapa atual.
 */
function buildNodes(
  lot: ProductionLot,
  runs: LotStepRun[],
): { nodes: StepNode[]; fromRoute: boolean } {
  const runByType = new Map<StepType, LotStepRun>();
  for (const run of runs) runByType.set(run.stepType, run);

  const route = lot.processRoute?.length
    ? [...lot.processRoute].sort((a, b) => a.sequence - b.sequence)
    : null;
  const types: StepType[] = route
    ? route.map((s) => s.stepType)
    : runs.map((r) => r.stepType);

  const nodes = types.map<StepNode>((stepType) => {
    const run = runByType.get(stepType);
    if (!run) return { stepType, state: "pending" };
    if (run.status === "COMPLETED") return { stepType, state: "done" };
    const blocked =
      run.status === "BLOCKED" ||
      (lot.status === "BLOCKED" && lot.currentStep === stepType);
    return {
      stepType,
      state: blocked ? "blocked" : "current",
      statusText: sentenceCase(stepStatusLabel(run.status)),
    };
  });

  return { nodes, fromRoute: route != null };
}

function NodeIcon({ node }: { node: StepNode }) {
  const Icon = STEP_ICON[node.stepType];
  if (node.state === "done") {
    return <Check className="size-5" strokeWidth={2.5} aria-hidden />;
  }
  if (node.state === "blocked") {
    return <TriangleAlert className="size-5" strokeWidth={2} aria-hidden />;
  }
  if (node.state === "current") {
    return <span className="size-3 rounded-full bg-white" aria-hidden />;
  }
  return <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />;
}

const NODE_CLASS: Record<NodeState, string> = {
  done: "border-[var(--factory-brand)] bg-[var(--factory-brand)] text-white",
  current:
    "pcp-step-current border-[var(--factory-brand-dark)] bg-[var(--factory-brand-dark)] text-white",
  blocked:
    "border-[var(--factory-danger)] bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]",
  pending:
    "border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] text-[var(--factory-text-muted)]",
};

export function ProductionFlowStepper({ lot }: { lot: ProductionLot | null }) {
  const [runs, setRuns] = useState<LotStepRun[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lotId = lot?.id ?? null;
  // Recarrega quando o lote muda de etapa/estado (o pai já recebe live reload).
  const version = lot
    ? `${lot.updatedAt}|${lot.status}|${lot.currentStep ?? ""}|${lot.currentStepStatus ?? ""}`
    : "";

  useEffect(() => {
    if (!lotId) return;
    let cancelled = false;
    async function loadRuns(id: string) {
      try {
        if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
        const data = await listStepRunsByLot(getFirestoreDb(), id);
        if (cancelled) return;
        setRuns(data);
        setLoadedFor(id);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Falha ao carregar etapas");
        setLoadedFor(id);
      }
    }
    void loadRuns(lotId);
    return () => {
      cancelled = true;
    };
  }, [lotId, version]);

  // Não mistura etapas de lotes diferentes: só usa as runs do lote selecionado.
  const ready = lot != null && loadedFor === lot.id;
  const model = useMemo(
    () => (lot && ready ? buildNodes(lot, runs) : null),
    [lot, runs, ready],
  );

  return (
    <section
      aria-label="Acompanhamento da produção"
      className="pcp-card pcp-enter pcp-enter-2 p-5"
    >
      <div className="flex items-center gap-2.5">
        <ChartNoAxesColumn
          className="size-[18px] text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
            Acompanhamento da produção
          </h2>
          {lot ? (
            <p className="text-xs text-[var(--factory-text-secondary)]">
              <span className="tabular-nums">{lot.lotCode}</span> · Fluxo de
              produção
            </p>
          ) : null}
        </div>
      </div>

      {!lot ? (
        <p className="mt-4 rounded-[10px] border border-dashed border-[var(--factory-border)] px-4 py-6 text-center text-[13px] text-[var(--factory-text-secondary)]">
          O acompanhamento aparece depois que a OP for liberada e o lote criado.
        </p>
      ) : error && !model ? (
        <p role="alert" className="mt-4 text-sm text-[var(--factory-danger)]">
          {error}
        </p>
      ) : !model ? (
        <div
          className="mt-5 h-[88px] animate-pulse rounded-[12px] bg-[var(--factory-neutral-bg)]/70"
          aria-busy="true"
          aria-label="Carregando etapas"
        />
      ) : model.nodes.length === 0 ? (
        <p className="mt-4 text-[13px] text-[var(--factory-text-secondary)]">
          Nenhuma etapa registrada para este lote.
        </p>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto pb-1">
            <ol className="flex min-w-max items-start">
              {model.nodes.map((node, index) => {
                const last = index === model.nodes.length - 1;
                return (
                  <li
                    key={node.stepType}
                    className="relative flex min-w-[92px] flex-1 flex-col items-center px-1 text-center"
                    aria-current={node.state === "current" ? "step" : undefined}
                  >
                    {!last ? (
                      <span
                        aria-hidden
                        className={`pcp-step-line absolute left-1/2 top-[21px] w-full border-t-2 ${
                          node.state === "done"
                            ? "border-solid border-[var(--factory-brand)]"
                            : "border-dashed border-[var(--factory-border)]"
                        }`}
                      />
                    ) : null}
                    <span
                      className={`pcp-step-node relative z-[1] flex size-[44px] items-center justify-center rounded-full border-2 ${NODE_CLASS[node.state]}`}
                    >
                      <NodeIcon node={node} />
                    </span>
                    <span
                      className={`mt-2 text-[13px] leading-tight ${
                        node.state === "pending"
                          ? "font-medium text-[var(--factory-text-muted)]"
                          : "font-semibold text-[var(--factory-text-primary)]"
                      }`}
                    >
                      {stepTypeLabel(node.stepType)}
                      <span className="sr-only"> ({STATE_TEXT[node.state]})</span>
                    </span>
                    {node.state === "current" || node.state === "blocked" ? (
                      <span
                        className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                          node.state === "blocked"
                            ? "bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]"
                            : "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
                        }`}
                      >
                        {node.state === "blocked" ? "Bloqueada" : "Etapa atual"}
                      </span>
                    ) : null}
                    {node.statusText ? (
                      <span className="mt-0.5 text-[11px] text-[var(--factory-text-secondary)]">
                        {node.statusText}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
          {!model.fromRoute ? (
            <p className="mt-3 text-[11px] text-[var(--factory-text-muted)]">
              Exibindo apenas as etapas já registradas — este lote não possui
              rota gravada.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
