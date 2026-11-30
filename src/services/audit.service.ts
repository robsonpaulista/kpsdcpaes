import type { Firestore } from "firebase/firestore";
import {
  listAuditEntries,
  saveAuditEntry,
} from "@/repositories/audit.repository";
import type { AuditAction, AuditEntry } from "@/types/audit";

export type AuditActor = { uid: string; email: string | null };

function newAuditId(): string {
  return `au_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

/** Registra um evento de acesso. Falhas são silenciosas: auditoria não pode travar o uso. */
export async function recordAudit(
  db: Firestore,
  actor: AuditActor,
  input: { action: AuditAction; path: string; detail?: string },
): Promise<void> {
  const entry: AuditEntry = {
    id: newAuditId(),
    userId: actor.uid,
    userEmail: actor.email,
    action: input.action,
    path: input.path,
    detail: input.detail?.slice(0, 200),
    userAgent:
      typeof navigator !== "undefined"
        ? navigator.userAgent.slice(0, 200)
        : undefined,
    at: new Date().toISOString(),
  };
  try {
    await saveAuditEntry(db, entry);
  } catch {
    /* sem rede ou sem permissão — não bloqueia a navegação */
  }
}

export async function loadAuditEntries(
  db: Firestore,
): Promise<AuditEntry[]> {
  return listAuditEntries(db);
}
