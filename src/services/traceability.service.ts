import type { Firestore } from "firebase/firestore";
import { listEquipment } from "@/repositories/equipment.repository";
import {
  listEventsByLot,
  listStepRunsByLot,
} from "@/repositories/execution.repository";
import {
  getLotByCode,
  getLotById,
  listLotsByOrder,
  listRecentLots,
} from "@/repositories/lots.repository";
import {
  getProductionOrder,
  listProductionOrders,
} from "@/repositories/orders.repository";
import {
  getProductById,
  listProducts,
} from "@/repositories/products.repository";
import { listIncidentsByLot } from "@/repositories/quality.repository";
import type { Equipment } from "@/types/equipment";
import type {
  LotStepRun,
  Product,
  ProductionEvent,
  ProductionLot,
  ProductionOrder,
} from "@/types/production";
import type { QualityIncident } from "@/types/quality";

export type TraceabilitySearchResult =
  | { kind: "lot"; lot: ProductionLot }
  | { kind: "orderLots"; order: ProductionOrder; lots: ProductionLot[] }
  | { kind: "orderWithoutLots"; order: ProductionOrder }
  | { kind: "none" };

/**
 * Busca da rastreabilidade (Doc 02 §34–35): código do lote ou id do lote;
 * senão OP por número externo, id externo ou id interno.
 */
export async function searchTraceability(
  db: Firestore,
  raw: string,
): Promise<TraceabilitySearchResult> {
  const term = raw.trim();
  if (!term) return { kind: "none" };

  const byCode = (await getLotByCode(db, term)) ?? (await getLotById(db, term));
  if (byCode) return { kind: "lot", lot: byCode };

  const lower = term.toLowerCase();
  const orders = await listProductionOrders(db);
  const order = orders.find(
    (o) =>
      o.externalOrderNumber.toLowerCase() === lower ||
      o.externalId.toLowerCase() === lower ||
      o.id.toLowerCase() === lower,
  );
  if (!order) return { kind: "none" };

  const lots = await listLotsByOrder(db, order.id);
  if (lots.length === 1) return { kind: "lot", lot: lots[0] };
  if (lots.length > 1) {
    return {
      kind: "orderLots",
      order,
      lots: [...lots].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    };
  }
  return { kind: "orderWithoutLots", order };
}

export type RecentTraceability = {
  lots: ProductionLot[];
  productsById: Record<string, Product>;
  orderNumbers: Record<string, string>;
};

export async function loadRecentTraceability(
  db: Firestore,
  limitCount = 15,
): Promise<RecentTraceability> {
  const [lots, products, orders] = await Promise.all([
    listRecentLots(db, limitCount),
    listProducts(db),
    listProductionOrders(db),
  ]);
  const productsById: Record<string, Product> = {};
  for (const p of products) productsById[p.id] = p;
  const orderNumbers: Record<string, string> = {};
  for (const o of orders) orderNumbers[o.id] = o.externalOrderNumber;
  return { lots, productsById, orderNumbers };
}

export type LotPassportData = {
  lot: ProductionLot;
  product: Product | null;
  order: ProductionOrder | null;
  events: ProductionEvent[];
  steps: LotStepRun[];
  incidents: QualityIncident[];
  equipmentById: Record<string, Equipment>;
};

/** Histórico completo do lote — mesmas fontes do detalhe anterior. */
export async function loadLotPassport(
  db: Firestore,
  lotId: string,
): Promise<LotPassportData> {
  const lot = await getLotById(db, lotId);
  if (!lot) throw new Error("Lote não encontrado.");
  const [product, order, events, steps, incidents, equipment] = await Promise.all([
    getProductById(db, lot.productId),
    getProductionOrder(db, lot.productionOrderId),
    listEventsByLot(db, lot.id),
    listStepRunsByLot(db, lot.id),
    listIncidentsByLot(db, lot.id),
    listEquipment(db),
  ]);
  const equipmentById: Record<string, Equipment> = {};
  for (const eq of equipment) equipmentById[eq.id] = eq;
  return { lot, product, order, events, steps, incidents, equipmentById };
}
