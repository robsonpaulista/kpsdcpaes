"use client";

import { ConnectionBadge } from "@/components/shared/ConnectionBadge";

/**
 * Indicador Ao vivo — reutiliza a lógica de conexão existente.
 * Não exibe “Ao vivo” se a conexão não puder ser confirmada.
 */
export function FactoryLiveIndicator({ dense = true }: { dense?: boolean }) {
  return <ConnectionBadge dense={dense} liveLabel />;
}
