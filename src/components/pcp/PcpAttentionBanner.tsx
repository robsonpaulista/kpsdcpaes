import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";

/**
 * Faixa de atenção — só renderiza quando há OPs com produto não mapeado.
 * (Aguardando validação ≠ produto não mapeado nos demais estados.)
 */
export function PcpAttentionBanner({
  count,
  singleOrderHref,
  onResolveMany,
}: {
  count: number;
  /** Com exatamente 1 OP pendente, leva direto ao fluxo de mapeamento dela. */
  singleOrderHref?: string;
  onResolveMany: () => void;
}) {
  if (count <= 0) return null;

  const actionClass =
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[color-mix(in_srgb,var(--factory-warning)_40%,var(--factory-border))] bg-[var(--factory-surface)] px-3.5 text-[13px] font-semibold text-[var(--factory-warning)] transition-colors duration-150 hover:bg-[var(--factory-warning)] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-warning)]";

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border border-[color-mix(in_srgb,var(--factory-warning)_26%,var(--factory-border))] bg-[var(--factory-warning-bg)] px-4 py-3"
    >
      <TriangleAlert
        className="size-6 shrink-0 text-[var(--factory-warning)]"
        strokeWidth={1.75}
        aria-hidden
      />
      <div className="min-w-0 flex-1 border-l border-[color-mix(in_srgb,var(--factory-warning)_30%,transparent)] pl-4">
        <p className="text-[15px] font-bold text-[var(--factory-warning)]">
          {count === 1
            ? "1 ordem requer atenção"
            : `${count} ordens requerem atenção`}
        </p>
        <p className="text-[13px] leading-snug text-[var(--factory-text-secondary)]">
          {count === 1
            ? "Produto não mapeado no Factory OS. Esta OP não pode ser liberada até o produto ser configurado."
            : "Produtos não mapeados no Factory OS. Essas OPs não podem ser liberadas até os produtos serem configurados."}
        </p>
      </div>
      {count === 1 && singleOrderHref ? (
        <Link href={singleOrderHref} className={actionClass}>
          Resolver
          <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
        </Link>
      ) : (
        <button type="button" onClick={onResolveMany} className={actionClass}>
          Ver ordens
          <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  );
}
