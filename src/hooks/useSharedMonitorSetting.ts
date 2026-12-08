"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  resetMonitorSettings,
  saveMonitorSettings,
  subscribeMonitorSettings,
  type MonitorSettingsDocId,
} from "@/repositories/monitor-settings.repository";

type Options<T> = {
  docId: MonitorSettingsDocId;
  /** Defaults versionados no código (sempre disponíveis, inclusive sem rede). */
  getDefaults: () => T[];
  /** Valida e mescla o payload salvo sobre os defaults. `null` = inválido. */
  parse: (payload: unknown[]) => T[] | null;
};

function describeError(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = String((err as { code: unknown }).code);
    if (code.includes("permission-denied")) {
      return "Sem permissão para salvar a calibração (requer Admin/Gerente).";
    }
  }
  return err instanceof Error ? err.message : "Falha ao salvar calibração";
}

/**
 * Configuração compartilhada do Monitor Digital, persistida no Firestore.
 * - Todos os usuários/PCs recebem a mesma calibração em tempo real.
 * - Edições locais não salvas não são sobrescritas por atualizações remotas.
 * - Sem documento salvo (ou offline), vale o default do código.
 */
export function useSharedMonitorSetting<T>({
  docId,
  getDefaults,
  parse,
}: Options<T>) {
  const { profile } = useFactoryRole();
  const actor = profile?.email ?? profile?.uid;

  const getDefaultsRef = useRef(getDefaults);
  const parseRef = useRef(parse);
  const actorRef = useRef(actor);
  useEffect(() => {
    getDefaultsRef.current = getDefaults;
    parseRef.current = parse;
    actorRef.current = actor;
  }, [getDefaults, parse, actor]);

  const [items, setItemsState] = useState<T[]>(() => getDefaults());
  const itemsRef = useRef(items);
  const dirtyRef = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setReady(true);
      return;
    }
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeMonitorSettings(
        getFirestoreDb(),
        docId,
        (stored) => {
          setReady(true);
          // Não atropela edição local em andamento (modo calibração).
          if (dirtyRef.current) return;
          const parsed =
            stored && stored.payload.length > 0
              ? parseRef.current(stored.payload)
              : null;
          setItemsState(parsed ?? getDefaultsRef.current());
        },
        () => setReady(true),
      );
    } catch {
      setReady(true);
    }
    return () => unsub?.();
  }, [docId]);

  const setItems = useCallback((next: T[] | ((prev: T[]) => T[])) => {
    dirtyRef.current = true;
    setDirty(true);
    setItemsState((prev) => (typeof next === "function" ? next(prev) : next));
  }, []);

  /** Grava no Firestore. Retorna `null` se OK, ou a mensagem de erro. */
  const save = useCallback(async (): Promise<string | null> => {
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      await saveMonitorSettings(
        getFirestoreDb(),
        docId,
        itemsRef.current as unknown[],
        actorRef.current,
      );
      dirtyRef.current = false;
      setDirty(false);
      return null;
    } catch (err) {
      return describeError(err);
    }
  }, [docId]);

  /** Volta ao default do código para todos os usuários. */
  const reset = useCallback(async (): Promise<string | null> => {
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      await resetMonitorSettings(getFirestoreDb(), docId, actorRef.current);
      dirtyRef.current = false;
      setDirty(false);
      setItemsState(getDefaultsRef.current());
      return null;
    } catch (err) {
      return describeError(err);
    }
  }, [docId]);

  return { items, setItems, save, reset, ready, dirty };
}
