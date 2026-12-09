import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import { ApiError } from "../../utils/ApiError";
import { serialize } from "../../utils/serialize";
import { packagingShortage, roundStock } from "./packaging.logic";

export { packagingShortage, requiredBase, roundStock, usageDemand } from "./packaging.logic";

export const PACKAGING_ITEMS = [
  { id: "burger-box", name: "Burger Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "loaded-box", name: "Loaded Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "mini-burger-box", name: "Mini Burger Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "bucket", name: "Bucket", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "korean-sauce", name: "Korean Sauce", baseUnit: "g", packSize: 1000, packLabel: "1 litre", lowStockAt: 100 },
];

export function presentPackaging(id: string, data: Record<string, unknown>) {
  const baseUnit = data.baseUnit === "g" || data.baseUnit === "ml" || data.baseUnit === "pcs"
    ? data.baseUnit
    : data.unit === "g" || data.unit === "ml" ? data.unit : "pcs";
  const availableQty = roundStock(Math.max(0, Number(data.availableQty) || 0));
  const packSize = roundStock(Math.max(0, Number(data.packSize) || 1));
  const lowStockAt = roundStock(Math.max(0, Number(data.lowStockAt ?? (baseUnit === "pcs" ? 10 : 100))));
  const status = availableQty <= 0 ? "Out of stock" : availableQty <= lowStockAt ? "Low stock" : "In stock";
  return {
    id,
    name: String(data.name || id),
    availableQty,
    stock: availableQty,
    unit: baseUnit,
    baseUnit,
    packSize,
    packLabel: typeof data.packLabel === "string" ? data.packLabel : "",
    lowStockAt,
    lowStockBills: Math.max(0, Math.min(3, Number(data.lowStockBills) || 0)),
    status,
  };
}

function collection() {
  return db().collection("packaging");
}

function slug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
}

export async function ensurePackaging() {
  const now = Timestamp.now();
  for (const item of PACKAGING_ITEMS) {
    const ref = collection().doc(item.id);
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({
        name: item.name,
        availableQty: 0,
        unit: item.baseUnit,
        baseUnit: item.baseUnit,
        packSize: item.packSize,
        packLabel: item.packLabel,
        lowStockAt: item.lowStockAt,
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }
    const data = snap.data() || {};
    const patch: Record<string, unknown> = {};
    if (!data.baseUnit) patch.baseUnit = item.baseUnit;
    if (!data.unit) patch.unit = item.baseUnit;
    if (!data.packSize) patch.packSize = item.packSize;
    if (!data.packLabel) patch.packLabel = item.packLabel;
    if (data.lowStockAt === undefined) patch.lowStockAt = item.lowStockAt;
    if (Object.keys(patch).length) await ref.set(patch, { merge: true });
  }
}

export async function createPackaging(input: { name: string; baseUnit: "pcs" | "g" | "ml"; packSize: number; packLabel?: string }) {
  const id = slug(input.name);
  const ref = collection().doc(id);
  if ((await ref.get()).exists) throw new ApiError(409, "An inventory item with this name already exists.");
  const now = Timestamp.now();
  const saved = {
    name: input.name.trim(),
    availableQty: 0,
    unit: input.baseUnit,
    baseUnit: input.baseUnit,
    packSize: roundStock(input.packSize),
    packLabel: input.packLabel?.trim() || "",
    lowStockAt: input.baseUnit === "pcs" ? 10 : 100,
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(saved);
  return serialize(presentPackaging(id, saved));
}

export async function listPackaging() {
  await ensurePackaging();
  const snap = await collection().get();
  const order = new Map(PACKAGING_ITEMS.map((item, index) => [item.id, index]));
  return serialize(
    snap.docs
      .map((doc) => presentPackaging(doc.id, doc.data()))
      .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99) || a.name.localeCompare(b.name)),
  );
}

async function changeStock(id: string, nextQty: (availableQty: number, packSize: number) => number) {
  const ref = collection().doc(id);
  const saved = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Inventory item not found.");
    const data = snap.data() || {};
    const current = presentPackaging(id, data);
    const availableQty = roundStock(nextQty(current.availableQty, current.packSize));
    if (availableQty < 0) throw new ApiError(400, packagingShortage(current.name, current.baseUnit, current.availableQty, Math.abs(availableQty)));
    const lowStockBills = availableQty <= current.lowStockAt && current.availableQty <= current.lowStockAt
      ? Math.max(0, Math.min(3, Number(data.lowStockBills) || 0))
      : 0;
    tx.set(ref, { availableQty, lowStockBills, updatedAt: Timestamp.now() }, { merge: true });
    return presentPackaging(id, { ...data, availableQty, lowStockBills });
  });
  return serialize(saved);
}

export function addPackagingStock(id: string, quantity: number, by: "pack" | "unit" = "unit") {
  return changeStock(id, (availableQty, packSize) => availableQty + (by === "pack" ? quantity * packSize : quantity));
}

export function setPackagingStock(id: string, availableQty: number) {
  return changeStock(id, () => availableQty);
}
