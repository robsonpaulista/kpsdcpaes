import { EquipmentTypeIcon } from "@/components/factory/EquipmentTypeIcon";
import {
  FactoryLiveLotCard,
  type LiveLotView,
} from "@/components/factory/FactoryLiveLotCard";
import { stepTypeToEquipmentType } from "@/lib/production/step-equipment";
import { formatStandardMinutes } from "@/lib/labels/timing";
import type { StepType } from "@/types/production";

type FactoryProcessStationProps = {
  sequence: number;
  stepType: StepType;
  stepLabel: string;
  standardDurationMinutes: number;
  lots: LiveLotView[];
  tick?: number;
};

export function FactoryProcessStation({
  sequence,
  stepType,
  stepLabel,
  standardDurationMinutes,
  lots,
  tick = 0,
}: FactoryProcessStationProps) {
  const seq = String(sequence).padStart(2, "0");

  return (
    <section className="flex min-h-[200px] min-w-0 flex-col overflow-hidden rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
      <div
        className="h-[3px] w-full bg-[var(--factory-brand)]"
        aria-hidden
      />

      <header className="px-3.5 pb-2 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--factory-brand-surface)] font-mono text-[11px] font-bold tabular-nums text-[var(--factory-brand-dark)]">
              {seq}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--factory-text-muted)]">
                  <EquipmentTypeIcon
                    type={stepTypeToEquipmentType(stepType)}
                    className="size-4"
                  />
                </span>
                <h3 className="truncate text-[13px] font-bold tracking-tight text-[var(--factory-text-primary)]">
                  {stepLabel}
                </h3>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--factory-text-muted)]">
                Meta: {formatStandardMinutes(standardDurationMinutes)}
              </p>
            </div>
          </div>
          <span className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-md bg-[var(--factory-neutral-bg)] px-1.5 py-0.5 font-mono text-[12px] font-bold tabular-nums text-[var(--factory-text-primary)]">
            {lots.length}
          </span>
        </div>
      </header>

      <ul className="flex flex-1 flex-col gap-2 px-3 pb-3">
        {lots.length === 0 ? (
          <li className="flex flex-1 items-center justify-center rounded-[10px] border border-dashed border-[var(--factory-border)] bg-[var(--factory-sidebar)] px-3 py-6 text-center text-[12px] text-[var(--factory-text-muted)]">
            Sem lotes nesta etapa
          </li>
        ) : (
          lots.map((view) => (
            <li key={view.lot.id}>
              <FactoryLiveLotCard view={view} tick={tick} />
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
