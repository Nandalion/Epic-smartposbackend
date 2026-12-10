import type { BillDraft, PaymentMethod, SaleRecord } from "@/lib/billing";
import { computeBill } from "@/lib/billing";
import type { ApiBill, ApiPayment } from "./types";

export function billToDraft(bill: ApiBill, held: boolean, summaryOpen = true): BillDraft {
  const cash = bill.payments.filter((payment) => payment.method === "CASH").reduce((sum, payment) => sum + payment.amount, 0);
  const card = bill.payments.filter((payment) => payment.method === "CARD").reduce((sum, payment) => sum + payment.amount, 0);
  const upi = bill.payments.filter((payment) => payment.method === "UPI").reduce((sum, payment) => sum + payment.amount, 0);
  const methods = new Set(bill.payments.map((payment) => payment.method));
  const paymentMethod: PaymentMethod = methods.size === 0 || methods.has("CASH") ? "cash" : methods.has("CARD") ? "card" : "upi";
  return {
    id: bill.id,
    number: bill.billNumber,
    tabNumber: bill.tabNumber || 1,
    held,
    summaryOpen,
    items: bill.items.map((item) => ({
      id: item.productId,
      name: item.name,
      price: item.unitPrice,
      image: item.image || "",
      categoryId: item.categoryId || "",
      quantity: item.quantity,
      note: item.note || "",
      parcelCharge: Number(item.parcelCharge) || 0,
    })),
    orderType: bill.orderType === "TAKEAWAY" ? "take-away" : "dine-in",
    customerName: bill.customer?.name || "",
    customerPhone: bill.customer?.mobile || "",
    tableLabel: bill.tableLabel || "",
    parcelCharge: Number.isFinite(bill.parcelChargeSetting) ? bill.parcelChargeSetting : 0,
    taxRate: Number.isFinite(bill.taxRate) ? bill.taxRate : 0,
    discountMode: bill.discountMode || "amount",
    discountInput: Number(bill.discountInput) || 0,
    extraCharge: Number(bill.extraCharge) || 0,
    paymentMethod,
    splitMode: methods.size > 1,
    payments: { cash, card, upi },
    amountReceived: paymentMethod === "card" ? card : paymentMethod === "upi" ? upi : cash,
    createdAt: bill.createdAt,
    printKot: bill.printKot === true,
    kitchenNote: bill.kitchenNote || "",
    version: bill.version,
  };
}

export function draftPayments(bill: BillDraft): ApiPayment[] {
  if (bill.splitMode) {
    return [
      bill.payments.cash > 0 ? { method: "CASH" as const, amount: bill.payments.cash } : null,
      bill.payments.card > 0 ? { method: "CARD" as const, amount: bill.payments.card } : null,
      bill.payments.upi > 0 ? { method: "UPI" as const, amount: bill.payments.upi } : null,
    ].filter((payment): payment is ApiPayment => Boolean(payment));
  }
  const payable = computeBill(bill).payable;
  if (bill.paymentMethod === "card") return [{ method: "CARD", amount: payable }];
  if (bill.paymentMethod === "upi") return [{ method: "UPI", amount: payable }];
  return bill.amountReceived > 0 ? [{ method: "CASH", amount: bill.amountReceived }] : [];
}

export function draftPatch(bill: BillDraft) {
  return {
    version: bill.version || 1,
    orderType: bill.orderType === "take-away" ? "TAKEAWAY" : "DINE_IN",
    items: bill.items.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      note: item.note?.trim() || "",
    })),
    customer: bill.customerName || bill.customerPhone ? { name: bill.customerName, mobile: bill.customerPhone } : null,
    discountMode: bill.discountMode,
    discountInput: bill.discountInput,
    extraCharge: bill.extraCharge || 0,
    payments: draftPayments(bill),
    kitchenNote: bill.kitchenNote,
    printKot: bill.printKot,
    tableLabel: bill.tableLabel,
  };
}

export function billToSale(bill: ApiBill): SaleRecord {
  const draft = billToDraft(bill, false);
  return {
    id: bill.id,
    number: bill.billNumber,
    items: draft.items,
    orderType: draft.orderType,
    customerName: draft.customerName,
    customerPhone: draft.customerPhone,
    tableLabel: draft.tableLabel,
    paymentMethod: draft.paymentMethod,
    splitMode: draft.splitMode,
    payments: draft.payments,
    amountReceived: bill.amountPaid,
    changeDue: bill.change,
    totals: {
      subtotal: bill.subtotal,
      parcel: bill.parcelCharge,
      discount: bill.discount,
      extra: Number(bill.extraCharge) || 0,
      tax: bill.taxAmount,
      net: bill.grandTotal,
      roundOff: 0,
      payable: bill.grandTotal,
    },
    openedAt: bill.createdAt,
    closedAt: bill.completedAt || bill.createdAt,
    settled: bill.status === "PAID",
    kotNumber: `KOT-${bill.billNumber.replace(/^ES-/, "")}`,
    kitchenNote: bill.kitchenNote || "",
    cashierName: bill.createdByName || "",
    billPrintStatus: bill.billPrintStatus,
    kotPrintStatus: bill.kotPrintStatus,
    billPrintedAt: bill.billPrintedAt,
    kotPrintedAt: bill.kotPrintedAt,
  };
}
