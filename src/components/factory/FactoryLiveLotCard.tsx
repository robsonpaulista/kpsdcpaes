"use client";

import { memo } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { FactoryStatusBadge } from "@/components/factory/FactoryStatusBadge";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import {
  formatDurationClock,
  remainingMs,
} from "@/lib/labels/timing";
import { getStepDefinition } from "@/domain/production/process-route";
import { computeTimingStatus } from "@/services/workflow.service";
import type { LotStepRun, ProductionLot, TimingStatus } from "@/types/production";

export type LiveLotView = {
  lot: ProductionLot;
  productName: string;
  imageUrl: string | null | undefined;
  step: LotStepRun | undefined;
};

function derivePresentation(
  view: LiveLotView,
): {
  badgeLabel: string;
  badgeTone: "success" | "warning" | "danger" | "info" | "neutral";
  timerLine: string | null;
  timerTone: "info" | "danger" | "warning" | "muted";
  timerHint: string;
  showLock: boolean;
} {
  const { lot, step } = view;

  if (lot.status === "BLOCKED" || step?.status === "BLOCKED") {
    return {
      badgeLabel: "Bloqueado",
      badgeTone: "danger",
      timerLine: null,
      timerTone: "muted",
      timerHint: "Lote bloqueado",
      showLock: true,
    };
  }

  const inProgress =
    step?.status === "IN_PROGRESS" &&
    Boolean(step.startedAt) &&
    Boolean(step.expectedFinishAt);

  if (inProgress && step?.startedAt && step.expectedFinishAt) {
    const def = getStepDefinition(step.stepType, lot.processRoute);
    const status: TimingStatus = computeTimingStatus(
      step.startedAt,
      step.expectedFinishAt,
      step.toleranceMinutes ?? def?.lateToleranceMinutes ?? 0,
    );
    const left = remainingMs(step.expectedFinishAt);
    const overdue = left < 0;

    if (status === "LATE" || overdue) {
      return {
        badgeLabel: "Em atraso",
        badgeTone: "danger",
        timerLine: `+${formatDurationClock(-left)}`,
        timerTone: "danger",
        timerHint: "Tempo excedido",
        showLock: false,
      };
    }

    if (status === "ATTENTION") {
      return {
        badgeLabel: "Atenção",
        badgeTone: "warning",
        timerLine: formatDurationClock(left),
        timerTone: "warning",
        timerHint: "Tempo restante",
        showLock: false,
      };
    }

    return {
      badgeLabel: "Em andamento",
      badgeTone: "info",
      timerLine: formatDurationClock(Math.max(0, left)),
      timerTone: "info",
      timerHint: "Tempo restante",
      showLock: false,
    };
  }

  return {
    badgeLabel: "Aguardando início",
    badgeTone: "warning",
    timerLine: null,
    timerTone: "muted",
    timerHint: "Aguardando início",
    showLock: false,
  };
}

const TIMER_CLASS = {
  info: "text-[var(--factory-info)]",
  danger: "text-[var(--factory-danger)]",
  warning: "text-[var(--factory-warning)]",
  muted: "text-[var(--factory-text-muted)]",
} as const;

function FactoryLiveLotCardInner({
  view,
  tick = 0,
}: {
  view: LiveLotView;
  /** Força recálculo do timer sem remontar o card. */
  tick?: number;
}) {
  void tick;
  const ui = derivePresentation(view);

  return (
    <Link
      href={`/app/cockpit/production/lots/${view.lot.id}`}
      className="block rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 py-2.5 transition-[border-color,background-color] duration-150 hover:border-[var(--factory-brand-light)] hover:bg-[var(--factory-header)]"
      title={view.productName}
    >
      <div className="flex items-center gap-1.5">
        <FactoryStatusBadge
          label={ui.badgeLabel}
          tone={ui.badgeTone}
          icon={
            ui.showLock ? (
              <Lock className="size-3" strokeWidth={2} aria-hidden />
            ) : undefined
          }
        />
      </div>

      <div className="mt-2 flex gap-2.5">
        <ProductThumbnail
          imageUrl={view.imageUrl}
          alt={view.productName}
          size="sm"
          className="!size-11 shrink-0 rounded-[7px] sm:!size-12"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-[var(--factory-text-primary)]">
            {view.productName}
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
            {view.lot.lotCode}
          </p>
        </div>
      </div>

      {ui.timerLine ? (
        <div className="mt-2">
          <p
            className={`font-mono text-[clamp(1.15rem,2.2cqw,1.45rem)] font-bold leading-none tracking-tight tabular-nums ${TIMER_CLASS[ui.timerTone]}`}
          >
            {ui.timerLine}
          </p>
          <p className="mt-1 text-[11px] text-[var(--factory-text-muted)]">
            {ui.timerHint}
          </p>
        </div>
      ) : (
        <p className="mt-2 text-[11px] font-medium text-[var(--factory-text-muted)]">
          {ui.timerHint}
        </p>
      )}
    </Link>
  );
}

export const FactoryLiveLotCard = memo(FactoryLiveLotCardInner);
