import {
  doc,
  onSnapshot,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { omitUndefined } from "@/lib/firestore/omit-undefined";

/** IDs dos documentos de calibração do Monitor Digital. */
export const MONITOR_SETTINGS_DOC = {
  layout: "plant_layout",
  animations: "plant_animations",
} as const;

export type MonitorSettingsDocId =
  (typeof MONITOR_SETTINGS_DOC)[keyof typeof MONITOR_SETTINGS_DOC];

/**
 * Envelope persistido. `payload` guarda a lista bruta (nós ou animações);
 * a validação/merge com os defaults é feita no cliente.
 */
export interface MonitorSettingsDoc {
  payload: unknown[];
  updatedAt: string;
  updatedBy?: string;
}

function settingsRef(db: Firestore, docId: MonitorSettingsDocId) {
  return doc(db, COLLECTIONS.monitorSettings, docId);
}

export async function saveMonitorSettings(
  db: Firestore,
  docId: MonitorSettingsDocId,
  payload: unknown[],
  actor?: string,
): Promise<void> {
  await setDoc(
    settingsRef(db, docId),
    omitUndefined({
      payload,
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    } satisfies MonitorSettingsDoc),
  );
}

/** Remove o documento customizado: o monitor volta aos defaults do código. */
export async function resetMonitorSettings(
  db: Firestore,
  docId: MonitorSettingsDocId,
  actor?: string,
): Promise<void> {
  await setDoc(
    settingsRef(db, docId),
    omitUndefined({
      payload: [],
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    } satisfies MonitorSettingsDoc),
  );
}

export function subscribeMonitorSettings(
  db: Firestore,
  docId: MonitorSettingsDocId,
  onChange: (doc: MonitorSettingsDoc | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    settingsRef(db, docId),
    (snap) => {
      onChange(snap.exists() ? (snap.data() as MonitorSettingsDoc) : null);
    },
    (err) => onError?.(err),
  );
}
