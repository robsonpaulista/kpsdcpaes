"use client";

import { useRef } from "react";
import { Printer, ScanLine, Tag } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import "@/components/pcp/pcp.css";

/**
 * Etiqueta do lote (Doc 02 §72 / Doc 11 #12).
 * Payload = lotCode — o mesmo valor que o Floor escaneia / digita.
 */
export function LotQrLabel({
  lotCode,
  productName,
  orderNumber,
  size = 168,
  compact = false,
  variant = "panel",
}: {
  lotCode: string;
  productName?: string | null;
  orderNumber?: string | null;
  size?: number;
  compact?: boolean;
  /**
   * card = apresentação lateral do PCP; side = passaporte do lote (QR ao lado
   * dos dados). Todas usam o mesmo payload e a mesma impressão.
   */
  variant?: "panel" | "card" | "side";
}) {
  const printRef = useRef<HTMLDivElement>(null);
  const value = lotCode.trim().toUpperCase();

  function handlePrint() {
    const node = printRef.current;
    if (!node) return;
    const win = window.open("", "_blank", "noopener,noreferrer,width=420,height=560");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>${value}</title>
<style>
  body{font-family:system-ui,sans-serif;margin:24px;text-align:center;color:#111}
  .code{font-size:22px;font-weight:700;letter-spacing:0.04em;margin-top:12px}
  .meta{font-size:13px;color:#444;margin-top:6px}
  svg{display:block;margin:0 auto}
</style></head><body>${node.innerHTML}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  if (variant === "side") {
    const meta = [productName, orderNumber ? `OP ${orderNumber}` : null].filter(Boolean);
    return (
      <section aria-label="Etiqueta de identificação" className="pcp-card px-4 py-4 sm:px-5">
        <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
          Etiqueta de identificação
        </h2>
        <div className="mt-3 flex items-center gap-4">
          {/* Fundo branco, sem filtros/transparência: contraste e área de segurança do QR. */}
          <div className="shrink-0 rounded-[12px] border border-[var(--factory-border)] bg-white p-1.5">
            <QRCodeSVG
              value={value}
              size={116}
              level="M"
              includeMargin
              bgColor="#ffffff"
              fgColor="#111111"
              aria-label={`QR Code do lote ${value}`}
            />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[1.15rem] font-bold tabular-nums tracking-wide text-[var(--factory-text-primary)]">
              {value}
            </p>
            {productName ? (
              <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">{productName}</p>
            ) : null}
            {orderNumber ? (
              <p className="text-[13px] tabular-nums text-[var(--factory-text-secondary)]">
                OP {orderNumber}
              </p>
            ) : null}
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--factory-text-muted)]">
              <ScanLine className="size-3.5" strokeWidth={1.75} aria-hidden />
              Escaneie no Floor
            </p>
          </div>
        </div>

        {/* Conteúdo impresso — idêntico às demais variantes. */}
        <div hidden>
          <div ref={printRef} className="inline-flex flex-col items-center">
            <QRCodeSVG
              value={value}
              size={size}
              level="M"
              includeMargin
              bgColor="#ffffff"
              fgColor="#111111"
            />
            <p className="mt-2 text-lg font-semibold tabular-nums tracking-wide text-dc-text">
              {value}
            </p>
            {meta.length > 0 ? (
              <p className="mt-0.5 max-w-[14rem] text-center text-xs text-dc-text-secondary">
                {meta.join(" · ")}
              </p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] transition-colors duration-150 hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
        >
          <Printer className="size-4" strokeWidth={1.75} aria-hidden />
          Imprimir etiqueta
        </button>
      </section>
    );
  }

  if (variant === "card") {
    return (
      <section
        aria-label="Etiqueta do lote"
        className="pcp-card flex h-full flex-col px-5 py-5"
      >
        <div className="flex items-start gap-3">
          <span
            className="pcp-icon-tile size-9"
            data-tone="brand"
            aria-hidden
          >
            <Tag className="size-[18px]" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
              Etiqueta do lote
            </h2>
            <p className="text-xs text-[var(--factory-text-secondary)]">
              Identificação e rastreabilidade
            </p>
          </div>
        </div>

        {/* Fundo branco, sem filtros/transparência: contraste e área de segurança do QR. */}
        <div className="mx-auto mt-4 rounded-[12px] border border-[var(--factory-border)] bg-white p-2">
          <div ref={printRef} className="inline-flex flex-col items-center">
            <QRCodeSVG
              value={value}
              size={size}
              level="M"
              includeMargin
              bgColor="#ffffff"
              fgColor="#111111"
            />
            <p className="mt-2 text-lg font-semibold tabular-nums tracking-wide text-dc-text">
              {value}
            </p>
            {productName || orderNumber ? (
              <p className="mt-0.5 max-w-[14rem] text-center text-xs text-dc-text-secondary">
                {[productName, orderNumber ? `OP ${orderNumber}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--factory-text-secondary)]">
          <ScanLine className="size-3.5" strokeWidth={1.75} aria-hidden />
          Escaneie no Floor
        </p>

        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--factory-brand-dark)] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--factory-brand-dark)_88%,black)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            <Printer className="size-4" strokeWidth={1.75} aria-hidden />
            Imprimir etiqueta
          </button>
        </div>
      </section>
    );
  }

  return (
    <div
      className={
        compact
          ? "flex flex-wrap items-center gap-4"
          : "rounded-[14px] border border-dc-border bg-dc-surface p-5"
      }
    >
      {!compact ? (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-dc-text">
              Etiqueta / QR do lote
            </h2>
            <p className="mt-1 text-xs text-dc-text-muted">
              Escaneie no Floor — payload = código do lote
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="h-9 rounded-xl border border-dc-border px-3 text-xs font-semibold text-dc-text hover:border-dc-orange"
          >
            Imprimir
          </button>
        </div>
      ) : null}

      <div ref={printRef} className="inline-flex flex-col items-center">
        <QRCodeSVG
          value={value}
          size={size}
          level="M"
          includeMargin
          bgColor="#ffffff"
          fgColor="#111111"
        />
        <p className="mt-2 text-lg font-semibold tabular-nums tracking-wide text-dc-text">
          {value}
        </p>
        {productName || orderNumber ? (
          <p className="mt-0.5 max-w-[14rem] text-center text-xs text-dc-text-secondary">
            {[productName, orderNumber ? `OP ${orderNumber}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}
      </div>

      {compact ? (
        <button
          type="button"
          onClick={handlePrint}
          className="h-9 self-center rounded-xl border border-dc-border px-3 text-xs font-semibold text-dc-text hover:border-dc-orange"
        >
          Imprimir
        </button>
      ) : null}
    </div>
  );
}
