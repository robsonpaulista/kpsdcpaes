import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import "@/components/pcp/pcp.css";

/**
 * Estado vazio do módulo — ícone industrial em superfície com leve volume.
 * Discreto: nunca ocupa a viewport inteira.
 */
export function QualityEmptyState({
  icon: Icon,
  title,
  detail,
  actions,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
  actions?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center text-center ${
        compact ? "px-4 py-8" : "px-4 py-10 sm:py-12"
      }`}
    >
      <span
        className={`pcp-icon-tile ${compact ? "size-14" : "size-16"}`}
        data-tone="brand"
        aria-hidden
      >
        <Icon className={compact ? "size-7" : "size-8"} strokeWidth={1.5} />
      </span>
      <p className="mt-4 font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
        {title}
      </p>
      {detail ? (
        <p className="mt-1 max-w-sm text-[13px] leading-snug text-[var(--factory-text-secondary)]">
          {detail}
        </p>
      ) : null}
      {actions ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
