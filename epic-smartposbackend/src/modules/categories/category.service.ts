import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import type { StaffRole } from "../../types/express";
import { ApiError } from "../../utils/ApiError";
import { serialize } from "../../utils/serialize";

function collection() {
  return db().collection("categories");
}

export async function listCategories(role: StaffRole) {
  const snap = await collection().get();
  return serialize(
    snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, any>)
      .filter((category) => role === "admin" || category.isActive !== false)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
  );
}

export async function createCategory(input: { name: string; sortOrder: number; isActive: boolean }) {
  const ref = collection().doc();
  const now = Timestamp.now();
  await ref.set({ ...input, createdAt: now, updatedAt: now });
  return serialize({ id: ref.id, ...input, createdAt: now, updatedAt: now });
}

export async function updateCategory(id: string, input: Record<string, unknown>) {
  const ref = collection().doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "Category not found.");
  await ref.set({ ...input, updatedAt: Timestamp.now() }, { merge: true });
  const saved = await ref.get();
  return serialize({ id: saved.id, ...saved.data() });
}

export async function deleteCategory(id: string) {
  const ref = collection().doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "Category not found.");
  const products = await db().collection("products").where("categoryId", "==", id).get();
  const refs = [ref];
  for (const product of products.docs) {
    refs.push(product.ref, db().collection("inventory").doc(product.id));
  }
  for (let index = 0; index < refs.length; index += 400) {
    const batch = db().batch();
    for (const target of refs.slice(index, index + 400)) batch.delete(target);
    await batch.commit();
  }
  return { id, productsRemoved: products.size };
}
