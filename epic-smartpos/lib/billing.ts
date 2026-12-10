import type { Product } from "./catalog";
import { round2 } from "./money";
import { loadStaffProfile } from "./staff";

export type OrderType = "dine-in" | "take-away";
export type PaymentMethod = "cash" | "card" | "upi";

export function serviceLines(sale: { orderType: OrderType; tableLabel?: string }) {
  const mode = sale.orderType === "dine-in" ? "Dine in" : "Take away";
  const value = sale.tableLabel?.trim() ?? "";
  if (!value) return [mode];
  if (sale.orderType === "dine-in") {
    return [mode, /^table\b/i.test(value) ? value : `Table: ${value}`];
  }
  return [mode, /^token\b/i.test(value) ? value : `Token: ${value}`];
}
export type DiscountMode = "amount" | "percent";

export interface CartItem extends Product {
  quantity: number;
  note?: string;
  parcelCharge?: number;
}

export interface Tender {
  cash: number;
  card: number;
  upi: number;
}

export interface BillDraft {
  id: string;
  number: string;
  tabNumber: number;
  held: boolean;
  summaryOpen: boolean;
  items: CartItem[];
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  tableLabel: string;
  parcelCharge: number;
  taxRate: number;
  discountMode: DiscountMode;
  discountInput: number;
  extraCharge: number;
  paymentMethod: PaymentMethod;
  splitMode: boolean;
  payments: Tender;
  amountReceived: number;
  createdAt: string;
  printKot: boolean;
  kitchenNote: string;
  version: number;
}

export interface BillTotals {
  subtotal: number;
  parcel: number;
  discount: number;
  extra: number;
  tax: number;
  net: number;
  roundOff: number;
  payable: number;
}

export interface SaleRecord {
  id: string;
  number: string;
  items: CartItem[];
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  tableLabel: string;
  paymentMethod: PaymentMethod;
  splitMode: boolean;
  payments: Tender;
  amountReceived: number;
  changeDue: number;
  totals: BillTotals;
  openedAt: string;
  closedAt: string;
  settled: boolean;
  kotNumber: string;
  kitchenNote: string;
  cashierName: string;
  billPrintStatus?: "printed" | "dialog" | "failed";
  kotPrintStatus?: "printed" | "dialog" | "failed";
  billPrintedAt?: string;
  kotPrintedAt?: string;
}

export interface PersistedRegister {
  nextNumber: number;
  bills: BillDraft[];
  activeId: string;
  sales: SaleRecord[];
}

export function formatBillNo(sequence: number) {
  return `ES-${String(sequence).padStart(4, "0")}`;
}

export function createBill(sequence: number): BillDraft {
  return {
    id: crypto.randomUUID(),
    number: formatBillNo(sequence),
    tabNumber: sequence,
    held: false,
    summaryOpen: true,
    items: [],
    orderType: "dine-in",
    customerName: "",
    customerPhone: "",
    tableLabel: "",
    parcelCharge: 0,
    taxRate: 0,
    discountMode: "amount",
    discountInput: 0,
    extraCharge: 0,
    paymentMethod: "cash",
    splitMode: false,
    payments: { cash: 0, card: 0, upi: 0 },
    amountReceived: 0,
    createdAt: new Date().toISOString(),
    printKot: false,
    kitchenNote: "",
    version: 1,
  };
}

export function billItemCount(bill: Pick<BillDraft, "items">) {
  return (bill.items ?? []).reduce((sum, item) => sum + item.quantity, 0);
}

export function billIsEmpty(bill: BillDraft) {
  return billItemCount(bill) === 0;
}

export function computeBill(bill: Pick<
  BillDraft,
  "items" | "orderType" | "parcelCharge" | "discountMode" | "discountInput" | "extraCharge" | "taxRate"
>): BillTotals {
  const subtotal = round2(
    bill.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const parcel = bill.orderType === "take-away"
    ? round2(bill.items.reduce((sum, item) => sum + Math.max(0, item.parcelCharge || 0) * item.quantity, 0))
    : 0;
  const base = round2(subtotal + parcel);
  const requested =
    bill.discountMode === "percent"
      ? round2(base * (Math.min(100, Math.max(0, bill.discountInput)) / 100))
      : round2(Math.max(0, bill.discountInput));
  const discount = round2(Math.min(base, requested));
  const net = round2(Math.max(0, base - discount));
  const tax = round2(net * Math.max(0, bill.taxRate || 0));
  const extra = round2(Math.max(0, bill.extraCharge || 0));
  const withTax = round2(net + tax + extra);
  const payable = Math.round(withTax);
  const roundOff = round2(payable - withTax);

  return {
    subtotal,
    parcel,
    discount,
    extra,
    tax,
    net,
    roundOff,
    payable,
  };
}

export function amountTendered(bill: Pick<BillDraft, "splitMode" | "payments" | "amountReceived" | "paymentMethod" | "items" | "orderType" | "parcelCharge" | "discountMode" | "discountInput" | "extraCharge" | "taxRate">) {
  if (bill.splitMode) {
    return round2(bill.payments.cash + bill.payments.card + bill.payments.upi);
  }
  if (bill.paymentMethod === "card" || bill.paymentMethod === "upi") {
    return computeBill(bill).payable;
  }
  return round2(Math.max(0, bill.amountReceived));
}

export function syncTender(bill: BillDraft): BillDraft {
  if (bill.splitMode || bill.paymentMethod === "cash") return bill;
  return { ...bill, amountReceived: computeBill(bill).payable };
}

export function toSale(bill: BillDraft, settled: boolean): SaleRecord {
  const totals = computeBill(bill);
  const received = amountTendered(bill);
  const applied = Math.min(received, totals.payable);
  const payments = bill.splitMode
    ? {
        cash: round2(bill.payments.cash),
        card: round2(bill.payments.card),
        upi: round2(bill.payments.upi),
      }
    : {
        cash: bill.paymentMethod === "cash" ? received : 0,
        card: bill.paymentMethod === "card" ? applied : 0,
        upi: bill.paymentMethod === "upi" ? applied : 0,
      };

  return {
    id: crypto.randomUUID(),
    number: bill.number,
    items: bill.items.map((item) => ({ ...item })),
    orderType: bill.orderType,
    customerName: bill.customerName.trim(),
    customerPhone: bill.customerPhone.trim(),
    tableLabel: bill.tableLabel.trim(),
    paymentMethod: bill.paymentMethod,
    splitMode: bill.splitMode,
    payments,
    amountReceived: received,
    changeDue: round2(Math.max(0, received - totals.payable)),
    totals,
    openedAt: bill.createdAt,
    closedAt: new Date().toISOString(),
    settled,
    kotNumber: `KOT-${bill.number.replace(/^ES-/, "")}`,
    kitchenNote: bill.kitchenNote.trim(),
    cashierName: loadStaffProfile().name,
  };
}

export type SalePrintPatch = Pick<
  SaleRecord,
  "billPrintStatus" | "kotPrintStatus" | "billPrintedAt" | "kotPrintedAt"
>;

export function updateStoredSale(id: string, patch: SalePrintPatch) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as PersistedRegister;
    if (!Array.isArray(parsed.sales)) return;
    parsed.sales = parsed.sales.map((sale) => (sale.id === id ? { ...sale, ...patch } : sale));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    return;
  }
}

export function emptyRegister(): PersistedRegister {
  const bill = createBill(1);
  return {
    nextNumber: 2,
    bills: [bill],
    activeId: bill.id,
    sales: [],
  };
}

function normalizeBill(bill: Partial<BillDraft>, fallbackTab: number): BillDraft {
  const sequence = bill.tabNumber || fallbackTab;
  const base = createBill(sequence);
  return {
    ...base,
    ...bill,
    id: bill.id || base.id,
    number: bill.number || base.number,
    tabNumber: sequence,
    held: false,
    summaryOpen: bill.summaryOpen !== false,
    items: Array.isArray(bill.items) ? bill.items : [],
    customerName: bill.customerName ?? "",
    customerPhone: bill.customerPhone ?? "",
    tableLabel: bill.tableLabel ?? "",
    parcelCharge: Number.isFinite(bill.parcelCharge) ? Number(bill.parcelCharge) : 0,
    taxRate: Number.isFinite(bill.taxRate) ? Number(bill.taxRate) : 0,
    discountInput: Number(bill.discountInput) || 0,
    extraCharge: Number(bill.extraCharge) || 0,
    amountReceived: Number(bill.amountReceived) || 0,
    payments: {
      cash: Number(bill.payments?.cash) || 0,
      card: Number(bill.payments?.card) || 0,
      upi: Number(bill.payments?.upi) || 0,
    },
    createdAt: bill.createdAt || base.createdAt,
    printKot: bill.printKot === true,
    kitchenNote: typeof bill.kitchenNote === "string" ? bill.kitchenNote : "",
    version: Number(bill.version) || 1,
  };
}

const STORAGE_KEY = "epic-smartpos.register.v1";

export function loadRegister(): PersistedRegister {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyRegister();
    const parsed = JSON.parse(raw) as PersistedRegister;
    if (!parsed || !Array.isArray(parsed.bills) || parsed.bills.length === 0) {
      return emptyRegister();
    }
    const fallbackActive = parsed.bills.some((bill) => bill.id === parsed.activeId)
      ? parsed.activeId
      : parsed.bills[0].id;
    const bills = parsed.bills.map((bill, index) => normalizeBill(bill, index + 1));
    const activeId = bills.some((bill) => bill.id === fallbackActive) ? fallbackActive : bills[0].id;
    const normalized = bills.map((bill) => ({ ...bill, held: bill.id !== activeId }));
    return {
      nextNumber: Number.isFinite(parsed.nextNumber) ? parsed.nextNumber : bills.length + 1,
      bills: normalized,
      activeId,
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
    };
  } catch {
    return emptyRegister();
  }
}

export function saveRegister(register: PersistedRegister) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(register));
}

export function readStoredSales(): SaleRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { sales?: SaleRecord[] };
    return Array.isArray(parsed.sales) ? parsed.sales : [];
  } catch {
    return [];
  }
}
