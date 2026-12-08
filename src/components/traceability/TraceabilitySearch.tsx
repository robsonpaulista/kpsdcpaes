"use client";

import {
  CircleAlert,
  Info,
  LoaderCircle,
  Search,
  SearchX,
  CircleCheck,
} from "lucide-react";
import { useId } from "react";
import "@/components/pcp/pcp.css";

export type SearchFeedback =
  | { kind: "idle" }
  | { kind: "empty" }
  | { kind: "searching" }
  | { kind: "found"; message: string }
  | { kind: "info"; message: string }
  | { kind: "notFound"; message: string }
  | { kind: "error"; message: string };

const FEEDBACK_STYLE = {
  empty: { icon: Info, className: "text-[var(--factory-text-secondary)]" },
  found: { icon: CircleCheck, className: "text-[var(--factory-success)]" },
  info: { icon: Info, className: "text-[var(--factory-text-secondary)]" },
  notFound: { icon: SearchX, className: "text-[var(--factory-warning)]" },
  error: { icon: CircleAlert, className: "text-[var(--factory-danger)]" },
} as const;

/** Busca horizontal compacta: código do lote ou OP (Enter ou botão). */
export function TraceabilitySearch({
  value,
  onChange,
  onSubmit,
  feedback,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  feedback: SearchFeedback;
}) {
  const inputId = useId();
  const feedbackId = useId();
  const searching = feedback.kind === "searching";

  let message: { text: string; kind: keyof typeof FEEDBACK_STYLE } | null = null;
  if (feedback.kind === "empty") {
    message = { text: "Informe o código do lote ou o número da OP.", kind: "empty" };
  } else if (
    feedback.kind === "found" ||
    feedback.kind === "info" ||
    feedback.kind === "notFound" ||
    feedback.kind === "error"
  ) {
    message = { text: feedback.message, kind: feedback.kind };
  }
  const style = message ? FEEDBACK_STYLE[message.kind] : null;
  const FeedbackIcon = style?.icon;

  return (
    <section
      aria-labelledby={`${inputId}-title`}
      className="pcp-card pcp-enter pcp-enter-1 bg-[color-mix(in_srgb,var(--factory-brand-surface)_45%,var(--factory-surface))] px-5 py-4 sm:px-6"
    >
      <h2
        id={`${inputId}-title`}
        className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]"
      >
        Localizar produção
      </h2>
      <p className="text-[13px] text-[var(--factory-text-secondary)]">
        Consulte o histórico completo de um lote.
      </p>

      <form
        role="search"
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Código do lote ou OP
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[var(--factory-text-muted)]"
            strokeWidth={2}
            aria-hidden
          />
          <input
            id={inputId}
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            placeholder="Código do lote ou OP"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={message ? feedbackId : undefined}
            aria-invalid={feedback.kind === "notFound" || feedback.kind === "error" || undefined}
            className="h-12 w-full rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] pl-11 pr-4 font-mono text-[15px] tabular-nums tracking-wide text-[var(--factory-text-primary)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:font-sans placeholder:tracking-normal placeholder:text-[var(--factory-text-muted)] focus:border-[var(--factory-brand)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--factory-brand)_22%,transparent)]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          aria-busy={searching}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-[12px] bg-[var(--factory-brand-dark)] px-7 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--factory-brand-dark)_88%,black)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-wait disabled:opacity-70 sm:min-w-[9rem]"
        >
          {searching ? (
            <LoaderCircle className="size-4 pcp-spin" strokeWidth={2} aria-hidden />
          ) : null}
          {searching ? "Buscando…" : "Buscar"}
        </button>
      </form>

      <p
        id={feedbackId}
        role={message?.kind === "error" ? "alert" : "status"}
        aria-live="polite"
        className={`flex min-h-0 items-center gap-1.5 text-[13px] font-medium ${
          message ? "mt-2.5" : ""
        } ${style?.className ?? ""}`}
      >
        {FeedbackIcon ? (
          <FeedbackIcon className="size-4 shrink-0" strokeWidth={2} aria-hidden />
        ) : null}
        {message?.text}
      </p>
    </section>
  );
}
