"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { recordAudit, type AuditActor } from "@/services/audit.service";
import type { AuditAction } from "@/types/audit";

/** Mesmo tipo de evento não é gravado de novo dentro desta janela (ms). */
const THROTTLE_MS = 3_000;

const EDITABLE_SELECTOR =
  "input, textarea, select, [contenteditable='true'], [contenteditable='']";

/**
 * Auditoria de acesso + barreiras leves.
 * Registra: sessão, navegação, troca de aba, PrintScreen e tentativas bloqueadas
 * (clique direito, copiar fora de campos, Ctrl/Cmd+P, Ctrl/Cmd+S).
 * Print de tela por outro meio não é detectável pelo navegador.
 */
export function AuditGuard() {
  const pathname = usePathname();
  const { profile } = useFactoryRole();
  const actorUid = profile?.uid ?? null;
  const actorEmail = profile?.email ?? null;
  const lastByAction = useRef<Partial<Record<AuditAction, number>>>({});
  const pathRef = useRef<string>(pathname);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  // Sessão + navegação
  useEffect(() => {
    if (!actorUid || !isFirebaseConfigured()) return;
    const actor: AuditActor = { uid: actorUid, email: actorEmail };
    const db = getFirestoreDb();
    void recordAudit(db, actor, {
      action: "SESSION_START",
      path: pathRef.current,
    });
  }, [actorUid, actorEmail]);

  useEffect(() => {
    if (!actorUid || !isFirebaseConfigured()) return;
    const actor: AuditActor = { uid: actorUid, email: actorEmail };
    void recordAudit(getFirestoreDb(), actor, {
      action: "PAGE_VIEW",
      path: pathname,
    });
  }, [pathname, actorUid, actorEmail]);

  // Barreiras + eventos
  useEffect(() => {
    if (!actorUid || !isFirebaseConfigured()) return;
    const actor: AuditActor = { uid: actorUid, email: actorEmail };
    const db = getFirestoreDb();

    function log(action: AuditAction, detail?: string) {
      const now = Date.now();
      const last = lastByAction.current[action] ?? 0;
      if (now - last < THROTTLE_MS) return;
      lastByAction.current[action] = now;
      void recordAudit(db, actor, {
        action,
        path: pathRef.current,
        detail,
      });
    }

    function isEditable(target: EventTarget | null): boolean {
      return target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null;
    }

    function onContextMenu(e: MouseEvent) {
      e.preventDefault();
      log("CONTEXT_MENU");
    }

    function onCopyOrCut(e: ClipboardEvent) {
      if (isEditable(e.target)) return;
      e.preventDefault();
      log("COPY_ATTEMPT", e.type);
    }

    function onKeyDown(e: KeyboardEvent) {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "p") {
        e.preventDefault();
        log("PRINT_ATTEMPT");
      } else if (key === "s") {
        e.preventDefault();
        log("SAVE_ATTEMPT");
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.key === "PrintScreen") log("PRINT_KEY");
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") log("TAB_HIDDEN");
    }

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("copy", onCopyOrCut);
    document.addEventListener("cut", onCopyOrCut);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("copy", onCopyOrCut);
      document.removeEventListener("cut", onCopyOrCut);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [actorUid, actorEmail]);

  return null;
}
