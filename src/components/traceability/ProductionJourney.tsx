"use client";

import { Check, TriangleAlert } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { stepTypeLabel } from "@/domain/production/process-route";
import type { JourneyStage } from "@/domain/traceability/journey";
import type { Equipment } from "@/types/equipment";
import type { ProductionEvent } from "@/types/production";
import type { QualityIncident } from "@/types/quality";
import { StageDetailPopover } from "./StageDetailPopover";
import { StageEquipmentAsset } from "./StageEquipmentAsset";
import { stageStatusText } from "./passport-format";
import "@/components/pcp/pcp.css";
import "./traceability.css";

const STATUS_DOT: Record<JourneyStage["state"], string> = {
  done: "bg-[var(--factory-success)] text-white border-[var(--factory-surface)]",
  current: "trace-live bg-[var(--factory-brand)] text-white border-[var(--factory-surface)]",
  blocked: "bg-[var(--factory-danger)] text-white border-[var(--factory-surface)]",
  pending: "bg-[var(--factory-surface)] text-[var(--factory-text-muted)] border-[var(--factory-border)]",
};

const STATUS_TEXT: Record<JourneyStage["state"], string> = {
  done: "bg-[var(--factory-success-bg)] text-[var(--factory-success)]",
  current: "bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]",
  blocked: "bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]",
  pending: "bg-[var(--factory-neutral-bg)] text-[var(--factory-text-muted)]",
};

function ProductionStageNode({
  stage,
  isLast,
  selected,
  incident,
  onSelect,
}: {
  stage: JourneyStage;
  isLast: boolean;
  selected: boolean;
  /** Ocorrência aberta vinculada à etapa (dado real), se houver. */
  incident: QualityIncident | undefined;
  onSelect: (stage: JourneyStage, el: HTMLButtonElement) => void;
}) {
  const label = stepTypeLabel(stage.stepType);
  const status = stageStatusText(stage);

  return (
    <li className="relative flex min-w-[112px] flex-1 snap-start justify-center">
      {!isLast ? (
        <span
          aria-hidden
          className="trace-connector absolute top-[46px] left-[calc(50%+48px)] right-[calc(-50%+48px)] h-[2px] rounded-full"
          style={{
            backgroundColor:
              stage.state === "done" ? "var(--factory-success)" : "var(--factory-border)",
          }}
        />
      ) : null}
      <button
        type="button"
        data-state={stage.state}
        data-selected={selected}
        aria-expanded={selected}
        aria-haspopup="dialog"
        aria-label={`${label}: ${status}${incident ? ", com ocorrência aberta" : ""}. Ver detalhes da etapa.`}
        onClick={(e) => onSelect(stage, e.currentTarget)}
        className="trace-stage group flex w-full flex-col items-center rounded-[14px] px-1 pb-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
      >
        <span className="trace-stage-plinth relative flex size-[92px] items-center justify-center rounded-[16px] border border-[var(--factory-border)]">
          <StageEquipmentAsset
            stepType={stage.stepType}
            className="trace-stage-asset size-[76px]"
          />
          <span
            aria-hidden
            className={`absolute -bottom-2.5 left-1/2 flex size-[22px] -translate-x-1/2 items-center justify-center rounded-full border-2 ${STATUS_DOT[stage.state]}`}
          >
            {stage.state === "done" ? (
              <Check className="size-3" strokeWidth={3.5} />
            ) : stage.state === "blocked" ? (
              <TriangleAlert className="size-3" strokeWidth={2.5} />
            ) : stage.state === "current" ? (
              <span className="size-1.5 rounded-full bg-white" />
            ) : null}
          </span>
          {incident ? (
            <span
              aria-hidden
              title="Ocorrência de qualidade aberta nesta etapa"
              className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-[var(--factory-surface)]"
              style={{
                backgroundColor: incident.blocksLot
                  ? "var(--factory-danger)"
                  : "var(--factory-warning)",
              }}
            >
              <TriangleAlert className="size-2.5 text-white" strokeWidth={3} />
            </span>
          ) : null}
        </span>
        <span className="mt-4 text-center text-[13px] font-semibold leading-tight text-[var(--factory-text-primary)]">
          {label}
        </span>
        <span
          className={`mt-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TEXT[stage.state]}`}
        >
          {status}
        </span>
      </button>
    </li>
  );
}

/**
 * Jornada produtiva renderizada a partir das etapas do lote (snapshot da
 * rota). Cada estação é independente e abre os detalhes registrados.
 */
export function ProductionJourney({
  stages,
  fromRoute,
  events,
  incidents,
  equipmentById,
}: {
  stages: JourneyStage[];
  fromRoute: boolean;
  events: ProductionEvent[];
  incidents: QualityIncident[];
  equipmentById: Record<string, Equipment>;
}) {
  const [selected, setSelected] = useState<{
    stage: JourneyStage;
    anchor: HTMLButtonElement;
  } | null>(null);
  const lastAnchor = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    setSelected(null);
    lastAnchor.current?.focus();
  }, []);

  function select(stage: JourneyStage, anchor: HTMLButtonElement) {
    lastAnchor.current = anchor;
    setSelected((prev) =>
      prev?.stage.stepType === stage.stepType ? null : { stage, anchor },
    );
  }

  const openIncidentFor = (stage: JourneyStage) =>
    incidents.find((i) => i.status === "OPEN" && i.stepType === stage.stepType);

  return (
    <section
      aria-label="Jornada produtiva"
      className="pcp-card pcp-enter pcp-enter-2 px-4 py-4 sm:px-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
            Jornada produtiva
          </h2>
          <p className="text-[12px] text-[var(--factory-text-secondary)]">
            {fromRoute
              ? "Rota registrada na liberação do lote."
              : "Lote sem snapshot de rota — exibindo as etapas registradas."}
          </p>
        </div>
        <p className="text-[12px] text-[var(--factory-text-muted)]">
          Selecione uma etapa para ver os detalhes
        </p>
      </div>

      {stages.length === 0 ? (
        <p className="mt-4 rounded-[12px] bg-[var(--factory-neutral-bg)] px-4 py-3 text-[13px] text-[var(--factory-text-secondary)]">
          Nenhuma etapa registrada para este lote.
        </p>
      ) : (
        <div className="-mx-2 mt-4 overflow-x-auto px-2 pb-2 pt-1 [scrollbar-width:thin]">
          <ol className="flex min-w-max snap-x gap-1 sm:min-w-0">
            {stages.map((stage, index) => (
              <ProductionStageNode
                key={stage.stepType}
                stage={stage}
                isLast={index === stages.length - 1}
                selected={selected?.stage.stepType === stage.stepType}
                incident={openIncidentFor(stage)}
                onSelect={select}
              />
            ))}
          </ol>
        </div>
      )}

      {selected ? (
        <StageDetailPopover
          stage={stages.find((s) => s.stepType === selected.stage.stepType) ?? selected.stage}
          totalStages={stages.length}
          anchor={selected.anchor}
          events={events}
          equipmentById={equipmentById}
          onClose={close}
        />
      ) : null}
    </section>
  );
}
