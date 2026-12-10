export interface ApiProduct {
  id: string;
  name: string;
  price: number;
  image?: string;
  categoryId: string;
  categoryName?: string;
  isAvailable: boolean;
  isActive: boolean;
  parcelCharge?: number;
  packagingUses?: { inventoryId: string; quantity: number; unit: string }[];
}

export interface ApiPackaging {
  id: string;
  name: string;
  availableQty: number;
  lowStockAt: number;
  lowStockBills?: number;
  unit: string;
  baseUnit: string;
  status: string;
}

export interface ApiPayment {
  method: "CASH" | "CARD" | "UPI";
  amount: number;
  reference?: string;
}

export interface ApiBill {
  id: string;
  billNumber: string;
  tabNumber: number;
  orderType: "DINE_IN" | "TAKEAWAY";
  status: "DRAFT" | "HELD" | "PENDING_PAYMENT" | "PAID" | "CANCELLED";
  customer: { name?: string; mobile?: string } | null;
  items: {
    productId: string;
    name: string;
    categoryId: string;
    image: string;
    quantity: number;
    unitPrice: number;
    total: number;
    note?: string;
    parcelCharge?: number;
  }[];
  subtotal: number;
  parcelCharge: number;
  discount: number;
  taxAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  change: number;
  payments: ApiPayment[];
  discountMode: "amount" | "percent";
  discountInput: number;
  extraCharge?: number;
  kitchenNote: string;
  printKot: boolean;
  tableLabel: string;
  parcelChargeSetting: number;
  taxRate: number;
  version: number;
  createdAt: string;
  completedAt?: string;
  createdByName?: string;
  billPrintStatus?: "printed" | "dialog" | "failed";
  kotPrintStatus?: "printed" | "dialog" | "failed";
  billPrintedAt?: string;
  kotPrintedAt?: string;
}
