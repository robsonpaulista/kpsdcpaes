"use client";

import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { stepTypeLabel } from "@/domain/production/process-route";
import {
  stageStandardMinutes,
  type JourneyStage,
} from "@/domain/traceability/journey";
import { productionEventLabel } from "@/lib/labels/production-events";
import { formatMinutesLabel } from "@/lib/labels/timing";
import type { Equipment } from "@/types/equipment";
import type { ProductionEvent } from "@/types/production";
import { StageEquipmentAsset } from "./StageEquipmentAsset";
import {
  NOT_RECORDED,
  STAGE_TONE,
  equipmentLabel,
  formatQuantity,
  formatShortDateTime,
  stageStatusText,
  stationLabel,
} from "./passport-format";
import "./traceability.css";

const WIDTH = 340;
const GAP = 10;
const MARGIN = 12;

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-[12px] text-[var(--factory-text-secondary)]">{label}</dt>
      <dd className="text-right text-[13px] font-semibold tabular-nums text-[var(--factory-text-primary)]">
        {value}
      </dd>
    </div>
  );
}

/**
 * Detalhes da etapa ancorados na estação clicada. Mantém-se dentro da
 * viewport (inverte para cima quando falta espaço) e vira painel inferior em
 * telas pequenas. Exibe somente o que existe nos registros.
 */
export function StageDetailPopover({
  stage,
  totalStages,
  anchor,
  events,
  equipmentById,
  onClose,
}: {
  stage: JourneyStage;
  totalStages: number;
  anchor: HTMLElement;
  events: ProductionEvent[];
  equipmentById: Record<string, Equipment>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [sheet, setSheet] = useState(false);

  const place = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw < 640) {
      setSheet(true);
      setPos(null);
      return;
    }
    setSheet(false);
    const rect = anchor.getBoundingClientRect();
    const height = el.offsetHeight;
    const left = Math.min(
      Math.max(rect.left + rect.width / 2 - WIDTH / 2, MARGIN),
      vw - WIDTH - MARGIN,
    );
    let top = rect.bottom + GAP;
    if (top + height > vh - MARGIN) {
      const above = rect.top - height - GAP;
      top = above >= MARGIN ? above : Math.max(MARGIN, vh - height - MARGIN);
    }
    setPos({ top, left });
  }, [anchor]);

  useLayoutEffect(() => {
    place();
  }, [place, stage]);

  useEffect(() => {
    const onMove = () => place();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [place]);

  useEffect(() => {
    ref.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function onPointer(e: PointerEvent) {
      const target = e.target as Node;
      if (ref.current?.contains(target) || anchor.contains(target)) return;
      onClose();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [anchor, onClose]);

  const run = stage.run;
  const standard = stageStandardMinutes(stage);
  const stepEvents = events.filter((e) => e.stepType === stage.stepType);
  const title = stepTypeLabel(stage.stepType);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Detalhes da etapa ${title}`}
      tabIndex={-1}
      className={`trace-popover fixed z-50 max-h-[min(70vh,560px)] overflow-y-auto rounded-[16px] border border-[var(--factory-border)] p-4 shadow-[0_18px_48px_-18px_rgba(45,35,25,0.35)] outline-none ${
        sheet ? "inset-x-3 bottom-3" : ""
      }`}
      style={
        sheet
          ? undefined
          : {
              width: WIDTH,
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
            }
      }
    >
      <div className="flex items-start gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-background)]">
          <StageEquipmentAsset stepType={stage.stepType} className="size-12" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-[var(--factory-text-muted)]">
            Etapa {stage.position} de {totalStages}
          </p>
          <h3 className="font-display text-[16px] font-bold leading-tight text-[var(--factory-text-primary)]">
            {title}
          </h3>
          <div className="mt-1">
            <OrderBadge tone={STAGE_TONE[stage.state]} label={stageStatusText(stage)} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--factory-brand)]"
        >
          <X className="size-4" strokeWidth={2} aria-hidden />
        </button>
      </div>

      {run ? (
        <dl className="mt-3 divide-y divide-[var(--factory-border)] border-t border-[var(--factory-border)]">
          <Row label="Entrada na fila" value={formatShortDateTime(run.readyAt)} />
          <Row label="Início" value={formatShortDateTime(run.startedAt)} />
          <Row label="Finalização" value={formatShortDateTime(run.finishedAt)} />
          <Row label="Tempo de espera" value={formatMinutesLabel(run.waitingDurationMinutes)} />
          <Row label="Tempo de processo" value={formatMinutesLabel(run.processDurationMinutes)} />
          <Row label="Tempo previsto" value={formatMinutesLabel(standard)} />
          {run.stationId ? <Row label="Estação" value={stationLabel(run.stationId)} /> : null}
          <Row
            label="Equipamento"
            value={equipmentLabel(run.equipmentId, equipmentById) ?? NOT_RECORDED}
          />
          <Row label="Operador" value={run.operatorId ?? NOT_RECORDED} />
          {run.inputQuantity != null ? (
            <Row label="Entrada" value={formatQuantity(run.inputQuantity)} />
          ) : null}
          {run.outputQuantity != null ? (
            <Row label="Saída" value={formatQuantity(run.outputQuantity)} />
          ) : null}
          {run.lossQuantity != null ? (
            <Row
              label="Perda"
              value={
                <>
                  {formatQuantity(run.lossQuantity)}
                  {run.lossQuantity > 0 ? (
                    <span className="block text-[11px] font-medium text-[var(--factory-text-secondary)]">
                      {run.lossReason ?? "Motivo não informado"}
                    </span>
                  ) : null}
                </>
              }
            />
          ) : null}
        </dl>
      ) : (
        <div className="mt-3 border-t border-[var(--factory-border)] pt-3 text-[13px] text-[var(--factory-text-secondary)]">
          Etapa ainda sem registro de execução.
          {standard != null ? (
            <dl className="mt-1">
              <Row label="Tempo previsto" value={formatMinutesLabel(standard)} />
            </dl>
          ) : null}
        </div>
      )}

      {stepEvents.length > 0 ? (
        <div className="mt-3 border-t border-[var(--factory-border)] pt-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--factory-text-muted)]">
            Eventos da etapa
          </p>
          <ul className="mt-1.5 space-y-1">
            {stepEvents.map((ev) => (
              <li key={ev.id} className="flex gap-2 text-[12px]">
                <span className="w-[4.5rem] shrink-0 tabular-nums text-[var(--factory-text-muted)]">
                  {formatShortDateTime(ev.occurredAt)}
                </span>
                <span className="min-w-0 text-[var(--factory-text-primary)]">
                  {productionEventLabel(ev)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
