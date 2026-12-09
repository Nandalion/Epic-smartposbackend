import { db } from "../../config/firebase";

export interface BusinessSettings {
  shopName: string;
  billPrefix: string;
  parcelCharge: number;
  taxRate: number;
}

const defaults: BusinessSettings = {
  shopName: "EPIC SNACKS",
  billPrefix: "ES",
  parcelCharge: 20,
  taxRate: 0,
};

export async function getSettings(): Promise<BusinessSettings> {
  const snap = await db().collection("settings").doc("business").get();
  const data = snap.data() ?? {};
  return {
    shopName: typeof data.shopName === "string" ? data.shopName : defaults.shopName,
    billPrefix: typeof data.billPrefix === "string" ? data.billPrefix : defaults.billPrefix,
    parcelCharge: Number.isFinite(data.parcelCharge) ? Number(data.parcelCharge) : defaults.parcelCharge,
    taxRate: Number.isFinite(data.taxRate) ? Number(data.taxRate) : defaults.taxRate,
  };
}
