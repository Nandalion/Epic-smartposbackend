import type { DiscountMode, OrderType, PayMethod } from "./pricing";

export interface BillLine {
  productId: string;
  name: string;
  categoryId: string;
  image: string;
  quantity: number;
  unitPrice: number;
  total: number;
  note: string;
  parcelCharge: number;
  packagingUses: { inventoryId: string; quantity: number; unit: string }[];
}

export interface BillPayment {
  method: PayMethod;
  amount: number;
  reference?: string;
  status: "RECORDED" | "REFUNDED";
}

export type BillStatus = "DRAFT" | "HELD" | "PENDING_PAYMENT" | "PAID" | "CANCELLED";

export interface BillWrite {
  orderType: OrderType;
  items: { productId: string; quantity: number; note?: string }[];
  customer: { name?: string; mobile?: string } | null;
  discountMode: DiscountMode;
  discountInput: number;
  extraCharge: number;
  payments: { method: PayMethod; amount: number; reference?: string }[];
  kitchenNote: string;
  printKot: boolean;
  tableLabel: string;
  version: number;
}
