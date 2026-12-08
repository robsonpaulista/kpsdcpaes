"use client";

import { useState } from "react";
import { STEP_ICON } from "@/components/factory/step-icons";
import type { StepType } from "@/types/production";
import { STATION_ASSETS } from "./station-assets";

/**
 * Miniatura do equipamento da etapa. Sem asset (ou falha ao carregar),
 * mostra o ícone da etapa — nunca emoji ou imagem genérica.
 */
export function StageEquipmentAsset({
  stepType,
  className = "",
}: {
  stepType: StepType;
  className?: string;
}) {
  const asset = STATION_ASSETS[stepType];
  const [failed, setFailed] = useState(false);

  if (!asset || failed) {
    const Icon = STEP_ICON[stepType];
    return (
      <span
        className={`flex items-center justify-center text-[var(--factory-text-muted)] ${className}`}
        aria-hidden
      >
        <Icon className="size-9" strokeWidth={1.4} />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset.src}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`object-contain drop-shadow-[0_6px_8px_rgba(60,45,30,0.12)] ${className}`}
    />
  );
}
