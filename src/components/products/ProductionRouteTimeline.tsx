import { stepTypeLabel } from "@/domain/production/process-route";
import { formatStandardMinutes } from "@/lib/labels/timing";
import type { ProcessRouteStep } from "@/types/production";

type ProductionRouteTimelineProps = {
  steps: ProcessRouteStep[];
};

/**
 * Timeline visual da rota configurada (não é acompanhamento de lote).
 */
export function ProductionRouteTimeline({ steps }: ProductionRouteTimelineProps) {
  if (steps.length === 0) {
    return (
      <p className="text-sm text-[var(--factory-text-secondary)]">
        Nenhuma etapa na rota.
      </p>
    );
  }

  return (
    <ol className="factory-route-timeline">
      {steps.map((step, index) => {
        const seq = String(step.sequence).padStart(2, "0");
        return (
          <li key={step.stepType} className="factory-route-timeline__item">
            {index > 0 ? (
              <span className="factory-route-timeline__line" aria-hidden />
            ) : null}
            <span className="factory-route-timeline__node">
              <span className="factory-route-timeline__num">{seq}</span>
              <span className="factory-route-timeline__label">
                {stepTypeLabel(step.stepType)}
              </span>
              <span className="factory-route-timeline__time">
                {formatStandardMinutes(step.standardDurationMinutes)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
