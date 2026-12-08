type FactoryStatusBadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "brand";

const TONE_CLASS: Record<FactoryStatusBadgeTone, string> = {
  success:
    "bg-[var(--factory-success-bg)] text-[var(--factory-success)]",
  warning:
    "bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]",
  danger: "bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]",
  info: "bg-[var(--factory-info-bg)] text-[var(--factory-info)]",
  neutral:
    "bg-[var(--factory-neutral-bg)] text-[var(--factory-neutral)]",
  brand:
    "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]",
};

export function FactoryStatusBadge({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: FactoryStatusBadgeTone;
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${TONE_CLASS[tone]}`}
    >
      {icon}
      {label}
    </span>
  );
}
