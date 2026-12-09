import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import { ApiError } from "../../utils/ApiError";
import { serialize } from "../../utils/serialize";

function collection() {
  return db().collection("customers");
}

export async function listCustomers(query: { mobile?: string; search?: string }) {
  const mobile = (query.mobile || "").replace(/\D/g, "");
  if (mobile) {
    const snap = await collection().doc(mobile).get();
    return snap.exists ? [serialize({ id: snap.id, ...snap.data() })] : [];
  }
  const snap = await collection().limit(200).get();
  const search = query.search?.trim().toLowerCase() || "";
  return serialize(
    snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, any>)
      .filter((customer) => !search || String(customer.name || "").toLowerCase().includes(search) || String(customer.mobile || "").includes(search))
  );
}

export async function getCustomer(id: string) {
  const snap = await collection().doc(id).get();
  if (!snap.exists) throw new ApiError(404, "Customer not found.");
  return serialize({ id: snap.id, ...snap.data() });
}

export async function saveCustomer(input: { name: string; mobile: string }) {
  const ref = collection().doc(input.mobile);
  const existing = await ref.get();
  const now = Timestamp.now();
  const data = {
    name: input.name,
    mobile: input.mobile,
    totalOrders: Number(existing.data()?.totalOrders || 0),
    totalSpent: Number(existing.data()?.totalSpent || 0),
    createdAt: existing.data()?.createdAt || now,
    updatedAt: now,
  };
  await ref.set(data);
  return serialize({ id: ref.id, ...data });
}

export async function updateCustomer(id: string, input: { name?: string; mobile?: string }) {
  const ref = collection().doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "Customer not found.");
  if (input.mobile && input.mobile !== id) throw new ApiError(400, "Mobile number is the customer record. Create a new customer instead of changing it.");
  await ref.set({ ...input, updatedAt: Timestamp.now() }, { merge: true });
  return getCustomer(id);
}
