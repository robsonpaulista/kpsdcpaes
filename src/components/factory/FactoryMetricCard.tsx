import type { LucideIcon } from "lucide-react";
import { FactoryStatusBadge } from "@/components/factory/FactoryStatusBadge";

type MetricTone = "default" | "success" | "warning" | "danger" | "neutral";

const VALUE_TONE: Record<MetricTone, string> = {
  default: "text-[var(--factory-text-primary)]",
  success: "text-[var(--factory-success)]",
  warning: "text-[var(--factory-warning)]",
  danger: "text-[var(--factory-danger)]",
  neutral: "text-[var(--factory-text-muted)]",
};

const BAR_TONE: Record<MetricTone, string> = {
  default: "bg-[var(--factory-brand)]",
  success: "bg-[var(--factory-success)]",
  warning: "bg-[var(--factory-warning)]",
  danger: "bg-[var(--factory-danger)]",
  neutral: "bg-[var(--factory-neutral)]",
};

type FactoryMetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
  tone?: MetricTone;
  badge?: { label: string; tone?: "success" | "warning" | "danger" | "neutral" | "info" | "brand" };
  /** 0–100; omitir quando não houver referência válida. */
  progress?: number | null;
};

export function FactoryMetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "default",
  badge,
  progress,
}: FactoryMetricCardProps) {
  const showProgress = progress != null && Number.isFinite(progress);

  return (
    <article className="flex min-h-[148px] flex-col rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-[18px] py-[18px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon
            className="size-4 shrink-0 text-[var(--factory-brand)]"
            strokeWidth={1.75}
            aria-hidden
          />
          <p className="truncate text-[13px] font-semibold text-[var(--factory-text-secondary)]">
            {label}
          </p>
        </div>
        {badge ? (
          <FactoryStatusBadge label={badge.label} tone={badge.tone ?? "neutral"} />
        ) : null}
      </div>

      <p
        className={`mt-3 font-display text-[clamp(1.85rem,2.4vw,2.35rem)] font-extrabold leading-none tracking-tight tabular-nums ${VALUE_TONE[tone]}`}
      >
        {value}
      </p>

      {detail ? (
        <p className="mt-2 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
          {detail}
        </p>
      ) : null}

      {showProgress ? (
        <div className="mt-auto pt-4">
          <div className="h-1.5 w-full rounded-full bg-[var(--factory-neutral-bg)]">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-out ${BAR_TONE[tone === "default" ? "default" : tone]}`}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-auto" />
      )}
    </article>
  );
}
