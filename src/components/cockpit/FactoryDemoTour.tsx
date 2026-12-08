"use client";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useDemoMenuSpotlight } from "@/hooks/useDemoMenuSpotlight";
import { FactoryDemoFlowchart } from "./FactoryDemoFlowchart";
import { FACTORY_DEMO_STEPS } from "./factory-demo-flow";
import "@/components/pcp/pcp.css";

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Tour Demo do Factory OS — explica o fluxo ERP → chão → qualidade →
 * equipamentos → cockpit → rastreabilidade, animando o menu lateral.
 */
export function FactoryDemoTour({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const { setSpotlight } = useDemoMenuSpotlight();
  const [index, setIndex] = useState(0);
  const total = FACTORY_DEMO_STEPS.length;
  const step = FACTORY_DEMO_STEPS[index]!;
  const Icon = step.icon;
  const isFirst = index === 0;
  const isLast = index === total - 1;

  useEffect(() => {
    if (!open) return;
    setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setSpotlight(null);
      return;
    }
    setSpotlight({ active: true, href: step.menuHref });
    return () => setSpotlight(null);
  }, [open, step.menuHref, setSpotlight]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(total - 1, i + 1));
  }, [total]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      <div
        className="absolute inset-y-0 right-0 bg-[color-mix(in_srgb,var(--factory-text-primary)_34%,transparent)] left-[var(--panel-width)]"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pcp-enter absolute top-1/2 left-[max(1rem,calc(var(--panel-width)+(100%-var(--panel-width))/2))] flex max-h-[min(88vh,760px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[16px] border border-[var(--factory-border)] bg-[var(--factory-surface)] shadow-[0_24px_64px_-20px_rgba(35,28,20,0.45)] outline-none ${
          step.showFlowchart
            ? "w-[min(100%-2rem,40rem)]"
            : "w-[min(100%-2rem,36rem)]"
        }`}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--factory-border)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--factory-brand-dark)]">
              Demo · Factory OS
            </p>
            <h2
              id={titleId}
              className="mt-0.5 font-display text-[1.25rem] font-extrabold tracking-tight text-[var(--factory-text-primary)]"
            >
              Como o sistema funciona
            </h2>
            <p className="mt-1 text-[13px] text-[var(--factory-text-secondary)]">
              Da ordem do ERP ao produto final rastreado.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar demo"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--factory-border)] text-[var(--factory-text-secondary)] transition-colors hover:border-[var(--factory-brand)] hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            <X className="size-4" strokeWidth={2} aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="mb-4 flex items-center gap-1.5" aria-hidden>
            {FACTORY_DEMO_STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ir para o passo ${i + 1}: ${s.title}`}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i === index
                    ? "bg-[var(--factory-brand)]"
                    : i < index
                      ? "bg-[color-mix(in_srgb,var(--factory-brand)_45%,var(--factory-border))]"
                      : "bg-[var(--factory-neutral-bg)]"
                }`}
              />
            ))}
          </div>

          <p className="text-[12px] font-semibold tabular-nums text-[var(--factory-text-muted)]">
            Passo {index + 1} de {total}
          </p>

          <div className="mt-3 flex items-start gap-4">
            <span
              className="pcp-icon-tile size-14 shrink-0"
              data-tone="brand"
              aria-hidden
            >
              <Icon className="size-7" strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.2rem] font-bold leading-snug tracking-tight text-[var(--factory-text-primary)]">
                {step.title}
              </h3>
              <p className="mt-1 text-[14px] font-semibold text-[var(--factory-brand-dark)]">
                {step.summary}
              </p>
            </div>
          </div>

          <p className="mt-4 text-[14px] leading-relaxed text-[var(--factory-text-secondary)]">
            {step.detail}
          </p>

          {step.menuTip ? (
            <p className="mt-3 text-[13px] font-medium leading-snug text-[var(--factory-brand-dark)]">
              {step.menuTip}
            </p>
          ) : null}

          {step.showFlowchart ? <FactoryDemoFlowchart /> : null}

          <Link
            href={step.href}
            onClick={onClose}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] transition-colors hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            {step.cta}
            <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
          </Link>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--factory-border)] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={isFirst}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-[var(--factory-text-secondary)] transition-colors hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-4" strokeWidth={2} aria-hidden />
            Anterior
          </button>
          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[var(--factory-text-primary)] px-5 text-sm font-semibold text-[var(--factory-surface)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
            >
              Concluir
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[var(--factory-brand-dark)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[color-mix(in_srgb,var(--factory-brand-dark)_88%,black)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
            >
              Próximo
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

export function FactoryDemoButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 text-sm font-semibold text-[var(--factory-text-primary)] shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
    >
      <Play className="size-4" strokeWidth={2} aria-hidden />
      Demo
    </button>
  );
}
