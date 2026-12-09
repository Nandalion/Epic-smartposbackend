export type OrderType = "DINE_IN" | "TAKEAWAY";
export type PayMethod = "CASH" | "CARD" | "UPI";
export type DiscountMode = "amount" | "percent";

export interface PriceItem {
  unitPrice: number;
  quantity: number;
  parcelCharge?: number;
}

export interface PricePayment {
  method: PayMethod;
  amount: number;
}

export interface PriceInput {
  items: PriceItem[];
  orderType: OrderType;
  parcelCharge: number;
  discountMode: DiscountMode;
  discountInput: number;
  extraCharge?: number;
  taxRate: number;
  payments: PricePayment[];
}

export interface PriceResult {
  subtotal: number;
  parcelCharge: number;
  discount: number;
  extraCharge: number;
  taxAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  change: number;
}

export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function priceBill(input: PriceInput): PriceResult {
  const subtotal = round2(input.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  const parcelCharge = input.orderType === "TAKEAWAY"
    ? round2(input.items.reduce((sum, item) => sum + Math.max(0, item.parcelCharge || 0) * item.quantity, 0))
    : 0;
  const base = round2(subtotal + parcelCharge);
  const requested =
    input.discountMode === "percent"
      ? round2((base * Math.min(100, Math.max(0, input.discountInput))) / 100)
      : round2(Math.max(0, input.discountInput));
  const discount = round2(Math.min(base, requested));
  const net = round2(Math.max(0, base - discount));
  const taxAmount = round2(net * Math.max(0, input.taxRate));
  const extraCharge = round2(Math.max(0, input.extraCharge || 0));
  const grandTotal = Math.round(round2(net + taxAmount + extraCharge));
  const amountPaid = round2(input.payments.reduce((sum, payment) => sum + Math.max(0, payment.amount), 0));
  const balanceDue = round2(Math.max(0, grandTotal - amountPaid));
  const change = round2(Math.max(0, amountPaid - grandTotal));
  return { subtotal, parcelCharge, discount, extraCharge, taxAmount, grandTotal, amountPaid, balanceDue, change };
}
