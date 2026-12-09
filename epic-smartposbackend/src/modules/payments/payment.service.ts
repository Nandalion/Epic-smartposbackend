import { db } from "../../config/firebase";
import type { StaffRole } from "../../types/express";
import { serialize } from "../../utils/serialize";

export async function listPayments(uid: string, role: StaffRole) {
  const snap = await db().collection("payments").limit(300).get();
  return serialize(
    snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, any>)
      .filter((payment) => role === "admin" || payment.cashierId === uid)
      .sort((a, b) => String(b.createdAt?.toDate?.() || "").localeCompare(String(a.createdAt?.toDate?.() || "")))
  );
}
