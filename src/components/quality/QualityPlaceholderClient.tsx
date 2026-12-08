import { ArrowLeft, Hourglass } from "lucide-react";
import Link from "next/link";
import { QualityEmptyState } from "./QualityEmptyState";
import "@/components/pcp/pcp.css";

type Props = {
  title: string;
  description: string;
};

/** Módulo reservado — critérios oficiais ainda não validados com a fábrica. */
export function QualityPlaceholderClient({ title, description }: Props) {
  return (
    <div className="space-y-5">
      <header>
        <Link
          href="/app/quality"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
        >
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
          Central de Qualidade
        </Link>
        <h1 className="mt-2 font-display text-[1.6rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] sm:text-[1.9rem]">
          {title}
        </h1>
        <p className="mt-0.5 text-sm text-[var(--factory-text-secondary)]">
          {description}
        </p>
      </header>
      <div className="pcp-card overflow-hidden">
        <QualityEmptyState
          compact
          icon={Hourglass}
          title="Disponível após validação da fábrica"
          detail="Enquanto isso, use a análise de apontamentos e as ocorrências na Central de Qualidade."
          actions={
            <Link
              href="/app/quality?fila=analise"
              className="inline-flex h-10 items-center rounded-[10px] bg-[var(--factory-text-primary)] px-4 text-sm font-semibold text-[var(--factory-surface)] hover:opacity-90"
            >
              Ir para a Central
            </Link>
          }
        />
      </div>
    </div>
  );
}
