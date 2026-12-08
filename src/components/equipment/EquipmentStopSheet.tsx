"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import {
  DOWNTIME_CATEGORIES,
  downtimeCategoryLabel,
} from "@/lib/labels/maintenance";
import type { StopEquipmentInput } from "@/services/equipment-ops.service";
import type { DowntimeCategory, Equipment } from "@/types/equipment";

type EquipmentStopSheetProps = {
  equipment: Equipment | null;
  busy: boolean;
  onClose: () => void;
  onStop: (input: Omit<StopEquipmentInput, "actor">) => Promise<boolean>;
};

/**
 * Drawer lateral para registro de parada (substitui formulário inline permanente).
 */
export function EquipmentStopSheet({
  equipment,
  busy,
  onClose,
  onStop,
}: EquipmentStopSheetProps) {
  const [category, setCategory] =
    useState<DowntimeCategory>("MECHANICAL_FAILURE");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!equipment) return;
    setCategory("MECHANICAL_FAILURE");
    setReason("");
  }, [equipment]);

  useEffect(() => {
    if (!equipment) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [equipment, onClose]);

  if (!equipment) return null;

  async function handleConfirm() {
    const ok = await onStop({ category, reason });
    if (ok) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal>
      <button
        type="button"
        className="absolute inset-0 bg-[var(--factory-text-primary)]/25"
        aria-label="Fechar"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-[var(--factory-border)] bg-[var(--factory-surface)] shadow-lg">
        <header className="flex items-start justify-between gap-3 border-b border-[var(--factory-border)] px-5 py-4">
          <div className="min-w-0">
            <p className="font-display text-[15px] font-bold text-[var(--factory-text-primary)]">
              Registrar parada
            </p>
            <p className="mt-0.5 font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)]">
              {equipment.code} · {equipment.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 items-center justify-center rounded-[8px] text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
            aria-label="Fechar"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <label className="block text-[12px] font-semibold text-[var(--factory-text-secondary)]">
            Categoria
            <Select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as DowntimeCategory)
              }
              className="mt-1.5 w-full"
              aria-label="Categoria da parada"
            >
              {DOWNTIME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {downtimeCategoryLabel(c)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-[12px] font-semibold text-[var(--factory-text-secondary)]">
            Detalhe (opcional)
            <Input
              type="text"
              placeholder="Descreva o motivo"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full"
            />
          </label>
          <p className="rounded-[10px] bg-[var(--factory-warning-bg)] px-3 py-2.5 text-[12px] text-[var(--factory-warning)]">
            A parada retira o equipamento da fila de recursos disponíveis do chão
            de fábrica.
          </p>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-[var(--factory-border)] px-5 py-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={() => void handleConfirm()}
          >
            {busy ? "Registrando…" : "Confirmar parada"}
          </Button>
        </footer>
      </aside>
    </div>
  );
}
