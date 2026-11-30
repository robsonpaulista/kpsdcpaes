import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { omitUndefined } from "@/lib/firestore/omit-undefined";
import type { AuditEntry } from "@/types/audit";

function auditCol(db: Firestore) {
  return collection(db, COLLECTIONS.auditLogs);
}

export async function saveAuditEntry(
  db: Firestore,
  entry: AuditEntry,
): Promise<void> {
  await setDoc(doc(auditCol(db), entry.id), omitUndefined({ ...entry }));
}

/** Eventos mais recentes primeiro. */
export async function listAuditEntries(
  db: Firestore,
  maxEntries = 500,
): Promise<AuditEntry[]> {
  const snap = await getDocs(
    query(auditCol(db), orderBy("at", "desc"), limit(maxEntries)),
  );
  return snap.docs.map((d) => d.data() as AuditEntry);
}
