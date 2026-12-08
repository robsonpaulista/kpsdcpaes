type FactoryChartCardProps = {
  title: string;
  actions?: React.ReactNode;
  legend?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function FactoryChartCard({
  title,
  actions,
  legend,
  children,
  className = "",
}: FactoryChartCardProps) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-4 sm:px-5 sm:py-5 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
          {title}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {legend}
          {actions}
        </div>
      </div>
      <div className="mt-3 min-w-0 flex-1">{children}</div>
    </section>
  );
}
