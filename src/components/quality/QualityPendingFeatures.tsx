import { ChevronDown, Hourglass } from "lucide-react";
import Link from "next/link";
import "@/components/pcp/pcp.css";

/**
 * Funcionalidades ainda sem critério oficial: seção discreta e recolhida.
 * Não são itens de navegação e não implementam regra alguma.
 */
export function QualityPendingFeatures() {
  return (
    <details className="pcp-card group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)] [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--factory-text-primary)]">
          <Hourglass
            className="size-4 text-[var(--factory-text-muted)]"
            strokeWidth={1.75}
            aria-hidden
          />
          Funcionalidades em validação
        </span>
        <ChevronDown
          className="size-4 text-[var(--factory-text-muted)] transition-transform duration-150 group-open:rotate-180"
          strokeWidth={2}
          aria-hidden
        />
      </summary>
      <div className="border-t border-[var(--factory-border)] px-5 py-4 text-[13px] text-[var(--factory-text-secondary)]">
        <p>
          Retrabalho e reprovação entram quando a fábrica validar os critérios
          oficiais. Até lá, use a análise de apontamentos e as ocorrências.
        </p>
        <div className="mt-3 flex flex-wrap gap-4">
          <Link
            href="/app/quality/rework"
            className="font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline"
          >
            Retrabalho
          </Link>
          <Link
            href="/app/quality/rejections"
            className="font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline"
          >
            Reprovações
          </Link>
        </div>
      </div>
    </details>
  );
}
