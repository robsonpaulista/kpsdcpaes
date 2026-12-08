"use client";

import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import "./quality.css";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Moldura do painel lateral de análise: diálogo modal com cabeçalho e rodapé
 * fixos, foco gerenciado, fechamento por Esc / overlay / botão e proteção
 * contra perda de dados digitados.
 */
export function QualityDrawerFrame({
  title,
  subtitle,
  dirty,
  onClose,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Há alterações não salvas: pede confirmação antes de fechar. */
  dirty: boolean;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dirtyRef = useRef(dirty);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    dirtyRef.current = dirty;
    onCloseRef.current = onClose;
  });

  const requestClose = useCallback(() => {
    if (
      dirtyRef.current &&
      !window.confirm("Descartar as alterações que ainda não foram salvas?")
    ) {
      return;
    }
    onCloseRef.current();
  }, []);

  // Foco: entra no painel e devolve ao elemento de origem ao fechar.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      previous?.focus?.();
    };
  }, []);

  // Bloqueia a rolagem do fundo enquanto o painel está aberto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      requestClose();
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

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      <div
        className="quality-overlay absolute inset-0 bg-[color-mix(in_srgb,var(--factory-text-primary)_32%,transparent)]"
        onClick={requestClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="quality-drawer absolute inset-y-0 right-0 flex w-full flex-col bg-[var(--factory-surface)] shadow-[-18px_0_48px_-24px_rgba(35,28,20,0.35)] outline-none sm:w-[min(38rem,100vw)] sm:border-l sm:border-[var(--factory-border)]"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--factory-border)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)]"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-[13px] text-[var(--factory-text-secondary)]">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Fechar painel"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--factory-border)] text-[var(--factory-text-secondary)] transition-colors hover:border-[var(--factory-brand)] hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            <X className="size-4" strokeWidth={2} aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>

        {footer ? (
          <footer className="shrink-0 border-t border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-3.5 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
