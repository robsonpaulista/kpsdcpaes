type ProductStatusProps = {
  active: boolean;
  compact?: boolean;
};

export function ProductStatus({ active, compact }: ProductStatusProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
        active
          ? "text-[var(--factory-success)]"
          : "text-[var(--factory-text-muted)]"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active ? "bg-[var(--factory-success)]" : "bg-[var(--factory-neutral)]"
        }`}
        aria-hidden
      />
      {compact ? (active ? "Ativo" : "Inativo") : active ? "Ativo" : "Inativo"}
    </span>
  );
}
