"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { listBlockedLots } from "@/repositories/lots.repository";
import { listProductionOrders } from "@/repositories/orders.repository";
import { listProducts } from "@/repositories/products.repository";
import { listQualityIncidents } from "@/repositories/quality.repository";
import {
  createQualityIncident,
  listQualityLossSignals,
  releaseBlockedLot,
  resolveQualityIncident,
} from "@/services/quality.service";
import type {
  Product,
  ProductionLot,
  StepType,
} from "@/types/production";
import type { QualityIncident, QualityLossSignal } from "@/types/quality";

export type CreateIncidentInput = {
  lotCodeOrId: string;
  description: string;
  blockLot: boolean;
  relatedStepRunId?: string;
  lossQuantity?: number;
  lossReason?: string;
  stepType?: StepType;
  stationId?: string;
};

/**
 * Fonte única de dados da Central de Qualidade.
 * Uma carga alimenta indicadores e filas (sem consultas duplicadas) e as
 * atualizações em segundo plano preservam o que já está na tela.
 *
 * As ações (registrar / resolver / liberar) propagam o erro ao chamador para
 * que o painel mantenha os dados digitados e permita nova tentativa.
 */
export function useQualityBoard() {
  const [incidents, setIncidents] = useState<QualityIncident[]>([]);
  const [signals, setSignals] = useState<QualityLossSignal[]>([]);
  const [blockedLots, setBlockedLots] = useState<ProductionLot[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orderNumbers, setOrderNumbers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const hasDataRef = useRef(false);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const db = getFirestoreDb();
      const [list, productList, orders, blocked] = await Promise.all([
        listQualityIncidents(db),
        listProducts(db),
        listProductionOrders(db),
        listBlockedLots(db),
      ]);
      // Reaproveita as ocorrências já carregadas.
      const lossSignals = await listQualityLossSignals(db, list);

      setIncidents(list);
      setSignals(lossSignals);
      setBlockedLots(blocked);
      setProducts(productList);
      const nums: Record<string, string> = {};
      for (const o of orders) nums[o.id] = o.externalOrderNumber;
      setOrderNumbers(nums);
      hasDataRef.current = true;
      setError(null);
    } catch (err) {
      // Falha em segundo plano não apaga o que já foi carregado.
      setError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!hasDataRef.current) {
        setIncidents([]);
        setSignals([]);
        setBlockedLots([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  const productsById = useMemo(() => {
    const map: Record<string, Product> = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const catalog = useMemo(
    () =>
      products
        .filter((p) => p.active)
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [products],
  );

  const pendingSignals = useMemo(
    () => signals.filter((s) => !s.hasIncident),
    [signals],
  );
  const openIncidents = useMemo(
    () => incidents.filter((i) => i.status === "OPEN"),
    [incidents],
  );

  /** Evita ações duplicadas enquanto uma operação está em andamento. */
  async function guarded<T>(action: () => Promise<T>): Promise<T> {
    if (busyRef.current) throw new Error("Aguarde a operação em andamento.");
    busyRef.current = true;
    setBusy(true);
    try {
      const result = await action();
      await load({ silent: true });
      return result;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function createIncident(input: CreateIncidentInput) {
    return guarded(() => createQualityIncident(getFirestoreDb(), input));
  }

  function resolveIncident(id: string, resolutionNote: string) {
    return guarded(() =>
      resolveQualityIncident(getFirestoreDb(), id, resolutionNote),
    );
  }

  function releaseLot(lotId: string, note: string) {
    return guarded(() => releaseBlockedLot(getFirestoreDb(), lotId, note));
  }

  return {
    incidents,
    signals,
    pendingSignals,
    openIncidents,
    blockedLots,
    catalog,
    productsById,
    orderNumbers,
    loading,
    error,
    busy,
    load,
    createIncident,
    resolveIncident,
    releaseLot,
  };
}
