import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import { ApiError } from "../../utils/ApiError";
import { serialize } from "../../utils/serialize";

export async function listInventory() {
  const snap = await db().collection("inventory").get();
  return serialize(snap.docs.map((doc) => ({ productId: doc.id, ...doc.data() })));
}

export async function updateInventory(productId: string, input: { trackStock: boolean; onHand: number }) {
  const product = await db().collection("products").doc(productId).get();
  if (!product.exists) throw new ApiError(404, "Product not found.");
  await db().collection("inventory").doc(productId).set({ ...input, updatedAt: Timestamp.now() }, { merge: true });
  return serialize({ productId, ...input });
}
