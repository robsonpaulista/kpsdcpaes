import type { LucideIcon } from "lucide-react";

type FactorySectionHeaderProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  live?: boolean;
};

export function FactorySectionHeader({
  title,
  description,
  icon: Icon,
  actions,
  live,
}: FactorySectionHeaderProps) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-0.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {Icon ? (
            <Icon
              className="size-4 shrink-0 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
          ) : null}
          <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
            {title}
          </h2>
          {live ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--factory-success)]">
              <span
                className="dc-live-dot size-1.5 rounded-full bg-[var(--factory-success)]"
                aria-hidden
              />
              Ao vivo
            </span>
          ) : null}
        </div>
        {description ? (
          <p className="mt-0.5 text-xs text-[var(--factory-text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
