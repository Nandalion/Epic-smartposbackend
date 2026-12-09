import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import type { StaffRole } from "../../types/express";
import { ApiError } from "../../utils/ApiError";
import { serialize } from "../../utils/serialize";
import { presentProduct } from "./product.shape";

function collection() {
  return db().collection("products");
}

function parcelChargeFor(name: unknown) {
  return /12\s*pc/i.test(String(name || "")) ? 10 : 5;
}

function parcelAmount(input: Record<string, unknown>, name: unknown, existing?: unknown) {
  if (Object.prototype.hasOwnProperty.call(input, "parcelCharge")) {
    const amount = Number(input.parcelCharge);
    return Number.isFinite(amount) ? Math.max(0, amount) : parcelChargeFor(name);
  }
  const current = Number(existing);
  return Number.isFinite(current) ? Math.max(0, current) : parcelChargeFor(name);
}

export async function listProducts(role: StaffRole, query: { categoryId?: string; search?: string; page: number; limit: number; includeInactive?: string }) {
  const snap = await collection().get();
  const search = query.search?.trim().toLowerCase() || "";
  const includeInactive = role === "admin" && query.includeInactive === "true";
  const rows = snap.docs
    .map((doc) => presentProduct(doc.id, doc.data() as Record<string, unknown>))
    .filter((product) => {
      if (role === "admin") {
        if (!includeInactive && !product.isActive) return false;
      } else if (product.isActive && !product.isAvailable) {
        return false;
      }
      if (query.categoryId && product.categoryId !== query.categoryId) return false;
      if (search && !product.name.toLowerCase().includes(search)) return false;
      return true;
    })
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.name).localeCompare(String(b.name)));
  const start = (query.page - 1) * query.limit;
  return { rows: serialize(rows.slice(start, start + query.limit)), total: rows.length, page: query.page, limit: query.limit };
}

export async function getProduct(id: string, role: StaffRole) {
  const snap = await collection().doc(id).get();
  if (!snap.exists) throw new ApiError(404, "Product not found.");
  const product = presentProduct(snap.id, snap.data() as Record<string, unknown>);
  if (role !== "admin" && (!product.isActive || !product.isAvailable)) throw new ApiError(404, "Product not found.");
  return serialize(product);
}

export async function createProduct(input: Record<string, unknown>) {
  const now = Timestamp.now();
  const ref = collection().doc();
  await ref.set({
    description: "",
    image: "",
    isAvailable: true,
    isActive: true,
    sortOrder: 0,
    taxRate: 0,
    charges: 0,
    discount: 0,
    ...input,
    parcelCharge: parcelAmount(input, input.name),
    createdAt: now,
    updatedAt: now,
  });
  const saved = await ref.get();
  return serialize({ id: saved.id, ...saved.data() });
}

export async function updateProduct(id: string, input: Record<string, unknown>) {
  const ref = collection().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "Product not found.");
  const current = snap.data() || {};
  const name = input.name ?? current.name;
  await ref.set({ ...input, parcelCharge: parcelAmount(input, name, current.parcelCharge), updatedAt: Timestamp.now() }, { merge: true });
  const saved = await ref.get();
  return serialize({ id: saved.id, ...saved.data() });
}

export async function deleteProduct(id: string) {
  const ref = collection().doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "Product not found.");
  const batch = db().batch();
  batch.delete(ref);
  batch.delete(db().collection("inventory").doc(id));
  await batch.commit();
  return { id };
}
