import { Timestamp, type DocumentData, type Transaction } from "firebase-admin/firestore";
import { db } from "../../config/firebase";
import type { StaffRole } from "../../types/express";
import { ApiError } from "../../utils/ApiError";
import { dailyBillSequence, formatBillNumber } from "../../utils/generateBillNumber";
import { businessDate, serialize } from "../../utils/serialize";
import { presentProduct } from "../products/product.shape";
import { getSettings } from "../settings/settings.service";
import { ensurePackaging, requiredBase, roundStock, usageDemand } from "../packaging/packaging.service";
import { priceBill, round2, type DiscountMode, type OrderType } from "./pricing";
import type { BillLine, BillPayment, BillStatus, BillWrite } from "./bill.types";

const LOCK_MS = 15 * 60 * 1000;

function bills() {
  return db().collection("bills");
}

function present(id: string, data: DocumentData) {
  return serialize({ id, ...data });
}

async function nextSequence(prefix: string) {
  const day = businessDate();
  const dayRef = db().collection("dailyCounters").doc(`bills-${day}`);
  const legacyRef = db().collection("dailyCounters").doc("sequence");
  return db().runTransaction(async (tx) => {
    const daySnap = await tx.get(dayRef);
    const legacySnap = await tx.get(legacyRef);
    const legacy = legacySnap.data();
    const next = dailyBillSequence(
      day,
      daySnap.exists ? Number(daySnap.data()?.nextBillNumber) : undefined,
      {
        day: typeof legacy?.day === "string" ? legacy.day : undefined,
        next: Number(legacy?.nextBillNumber),
      },
    );
    const saved = { nextBillNumber: next + 1, day };
    tx.set(dayRef, saved, { merge: true });
    tx.set(legacyRef, saved, { merge: true });
    return formatBillNumber(prefix, next);
  });
}

async function nextTab(uid: string) {
  const ref = db().collection("users").doc(uid);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const next = Number(snap.data()?.nextTab) || 1;
    tx.set(ref, { nextTab: next + 1 }, { merge: true });
    return next;
  });
}

function normalizeMobile(value?: string) {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length !== 10) throw new ApiError(400, "Enter a 10-digit mobile number, or leave it blank.");
  return digits;
}

async function pricedLines(tx: Transaction, items: BillWrite["items"]): Promise<BillLine[]> {
  const lines: BillLine[] = [];
  for (const item of items) {
    const snap = await tx.get(db().collection("products").doc(item.productId));
    const raw = snap.data() as Record<string, unknown> | undefined;
    const product = raw ? presentProduct(snap.id, raw) : null;
    if (!snap.exists || !product || !product.isActive || !product.isAvailable) {
      throw new ApiError(400, "One of the products is unavailable. Refresh the menu and try again.");
    }
    const unitPrice = round2(product.price);
    lines.push({
      productId: item.productId,
      name: product.name,
      categoryId: product.categoryId,
      image: product.image,
      quantity: item.quantity,
      unitPrice,
      total: round2(unitPrice * item.quantity),
      note: item.note?.trim() || "",
      parcelCharge: round2(Math.max(0, product.parcelCharge || 0)),
      packagingUses: product.packagingUses,
    });
  }
  return lines;
}

function editable(data: DocumentData, uid: string, role: StaffRole) {
  if (data.status === "PAID" || data.status === "CANCELLED") {
    throw new ApiError(409, "A completed bill cannot be changed.");
  }
  if (role !== "admin" && data.createdBy !== uid && data.lockedBy !== uid) {
    throw new ApiError(403, "This bill belongs to another cashier.");
  }
  const lockedBy = typeof data.lockedBy === "string" ? data.lockedBy : "";
  const lockUntil = data.lockExpiresAt instanceof Timestamp ? data.lockExpiresAt.toMillis() : 0;
  if (lockedBy && lockedBy !== uid && lockUntil > Date.now()) {
    throw new ApiError(409, "Another cashier is editing this bill.");
  }
}

function applyMoney(lines: BillLine[], input: BillWrite, parcelSetting: number, taxRate: number) {
  const customerMobile = normalizeMobile(input.customer?.mobile);
  const priced = priceBill({
    items: lines.map((line) => ({ unitPrice: line.unitPrice, quantity: line.quantity, parcelCharge: line.parcelCharge })),
    orderType: input.orderType,
    parcelCharge: parcelSetting,
    discountMode: input.discountMode,
    discountInput: input.discountInput,
    extraCharge: input.extraCharge,
    taxRate,
    payments: input.payments,
  });
  const payments: BillPayment[] = input.payments
    .filter((payment) => payment.amount > 0)
    .map((payment) => ({ ...payment, amount: round2(payment.amount), status: "RECORDED" as const }));
  return {
    ...priced,
    items: lines,
    orderType: input.orderType,
    discountMode: input.discountMode as DiscountMode,
    discountInput: input.discountInput,
    extraCharge: round2(Math.max(0, input.extraCharge || 0)),
    payments,
    customer: input.customer && (input.customer.name || customerMobile)
      ? { name: input.customer.name?.trim() || "", mobile: customerMobile }
      : null,
    kitchenNote: input.kitchenNote,
    printKot: input.printKot,
    tableLabel: input.tableLabel,
    parcelChargeSetting: parcelSetting,
    taxRate,
  };
}

export async function createDraft(uid: string, name: string) {
  const settings = await getSettings();
  const [billNumber, tabNumber] = await Promise.all([nextSequence(settings.billPrefix), nextTab(uid)]);
  const now = Timestamp.now();
  const ref = bills().doc();
  const money = priceBill({
    items: [],
    orderType: "DINE_IN",
    parcelCharge: settings.parcelCharge,
    discountMode: "amount",
    discountInput: 0,
    taxRate: settings.taxRate,
    payments: [],
  });
  const data = {
    billNumber,
    tabNumber,
    orderType: "DINE_IN" as OrderType,
    status: "DRAFT" as BillStatus,
    customer: null,
    items: [],
    discountMode: "amount",
    discountInput: 0,
    payments: [],
    kitchenNote: "",
    printKot: false,
    tableLabel: "",
    parcelChargeSetting: settings.parcelCharge,
    taxRate: settings.taxRate,
    ...money,
    version: 1,
    lockedBy: uid,
    lockExpiresAt: Timestamp.fromMillis(Date.now() + LOCK_MS),
    createdBy: uid,
    createdByName: name,
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(data);
  return present(ref.id, data);
}

export async function listBills(_uid: string, _role: StaffRole, query: { status?: BillStatus; from?: string; to?: string; mine?: string }) {
  const snap = await bills().limit(500).get();
  const rows = snap.docs
    .map((doc) => present(doc.id, doc.data()))
    .filter((bill) => {
      const record = bill as { status?: string; createdAt?: string; updatedAt?: string; completedAt?: string };
      if ((query.status || "PAID") !== record.status) return false;
      const stamp = record.completedAt || record.createdAt || record.updatedAt;
      const day = businessDate(new Date(stamp || Date.now()));
      if (query.from && day < query.from) return false;
      if (query.to && day > query.to) return false;
      return true;
    })
    .sort((a, b) => String((b as { createdAt?: string }).createdAt).localeCompare(String((a as { createdAt?: string }).createdAt)));
  return rows;
}

export async function listHeld() {
  const snap = await bills().where("status", "==", "HELD").limit(100).get();
  return snap.docs
    .map((doc) => present(doc.id, doc.data()))
    .sort((a, b) => String((a as { createdAt?: string }).createdAt).localeCompare(String((b as { createdAt?: string }).createdAt)));
}

export async function getBill(id: string, uid: string, role: StaffRole) {
  const snap = await bills().doc(id).get();
  if (!snap.exists) throw new ApiError(404, "Bill not found.");
  const data = snap.data()!;
  if (role !== "admin" && role !== "cashier") {
    throw new ApiError(403, "You cannot open this bill.");
  }
  return present(snap.id, data);
}

async function mutate(id: string, uid: string, role: StaffRole, version: number, change: (tx: Transaction, data: DocumentData) => DocumentData) {
  const ref = bills().doc(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Bill not found.");
    const current = snap.data()!;
    editable(current, uid, role);
    if (Number(current.version) !== version) throw new ApiError(409, "This bill changed on another screen. Reload it and try again.");
    const next = change(tx, current);
    const saved = {
      ...current,
      ...next,
      version: Number(current.version) + 1,
      updatedAt: Timestamp.now(),
    };
    tx.set(ref, saved);
    return present(ref.id, saved);
  });
}

export async function updateBill(id: string, uid: string, role: StaffRole, input: BillWrite) {
  const settings = await getSettings();
  const ref = bills().doc(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Bill not found.");
    const current = snap.data()!;
    editable(current, uid, role);
    if (Number(current.version) !== input.version) throw new ApiError(409, "This bill changed on another screen. Reload it and try again.");
    const lines = await pricedLines(tx, input.items);
    const saved = {
      ...current,
      ...applyMoney(lines, input, settings.parcelCharge, settings.taxRate),
      status: current.status === "HELD" ? "DRAFT" : current.status,
      version: Number(current.version) + 1,
      updatedAt: Timestamp.now(),
      lockedBy: uid,
      lockExpiresAt: Timestamp.fromMillis(Date.now() + LOCK_MS),
    };
    tx.set(ref, saved);
    return present(ref.id, saved);
  });
}

export async function holdBill(id: string, uid: string, role: StaffRole, version: number) {
  return mutate(id, uid, role, version, (_tx, current) => {
    if (!Array.isArray(current.items) || current.items.length === 0) {
      throw new ApiError(400, "Add items before holding this bill.");
    }
    return { status: "HELD", lockedBy: "", lockExpiresAt: null };
  });
}

export async function resumeBill(id: string, uid: string, role: StaffRole) {
  const ref = bills().doc(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Bill not found.");
    const current = snap.data()!;
    if (current.status !== "HELD" && current.status !== "DRAFT") throw new ApiError(409, "Only a held bill can be restored.");
    const lockedBy = typeof current.lockedBy === "string" ? current.lockedBy : "";
    const lockUntil = current.lockExpiresAt instanceof Timestamp ? current.lockExpiresAt.toMillis() : 0;
    if (lockedBy && lockedBy !== uid && lockUntil > Date.now()) throw new ApiError(409, "Another cashier is editing this bill.");
    const saved = {
      ...current,
      status: "DRAFT",
      lockedBy: uid,
      lockExpiresAt: Timestamp.fromMillis(Date.now() + LOCK_MS),
      version: Number(current.version) + 1,
      updatedAt: Timestamp.now(),
    };
    tx.set(ref, saved);
    return present(ref.id, saved);
  });
}

export async function releaseHold(id: string, uid: string, role: StaffRole) {
  const ref = bills().doc(id);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Bill not found.");
    const current = snap.data()!;
    if (current.status !== "HELD") throw new ApiError(409, "This bill is not on hold.");
    if (role !== "admin" && current.createdBy !== uid) throw new ApiError(403, "You cannot remove another cashier's held bill.");
    tx.delete(ref);
    tx.delete(db().collection("orders").doc(id));
    tx.set(db().collection("auditLogs").doc(), {
      action: "BILL_HOLD_REMOVED",
      billId: id,
      billNumber: current.billNumber,
      actorId: uid,
      createdAt: Timestamp.now(),
    });
  });
}

function addSummary(current: DocumentData | undefined, delta: { bills: number; amount: number; discount: number; cash: number; card: number; upi: number; cancelled: number }, lines: BillLine[]) {
  const products = { ...(current?.products ?? {}) } as Record<string, { name: string; quantity: number; amount: number }>;
  for (const line of lines) {
    const prev = products[line.productId] ?? { name: line.name, quantity: 0, amount: 0 };
    products[line.productId] = {
      name: line.name,
      quantity: prev.quantity + line.quantity * (delta.bills >= 0 ? 1 : -1),
      amount: round2(prev.amount + line.total * (delta.bills >= 0 ? 1 : -1)),
    };
  }
  return {
    bills: Number(current?.bills || 0) + delta.bills,
    amount: round2(Number(current?.amount || 0) + delta.amount),
    discount: round2(Number(current?.discount || 0) + delta.discount),
    cash: round2(Number(current?.cash || 0) + delta.cash),
    card: round2(Number(current?.card || 0) + delta.card),
    upi: round2(Number(current?.upi || 0) + delta.upi),
    cancelled: Number(current?.cancelled || 0) + delta.cancelled,
    products,
  };
}

export async function completeBill(id: string, uid: string, role: StaffRole, name: string, version: number, payments: BillWrite["payments"]) {
  const settings = await getSettings();
  await ensurePackaging();
  const ref = bills().doc(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "Bill not found.");
    const current = snap.data()!;
    if (current.status === "PAID") return present(snap.id, current);
    editable(current, uid, role);
    if (Number(current.version) !== version) throw new ApiError(409, "This bill changed on another screen. Reload it and try again.");
    if (!Array.isArray(current.items) || current.items.length === 0) throw new ApiError(400, "Add items before placing the order.");

    const lines = await pricedLines(tx, current.items.map((item: BillLine) => ({ productId: item.productId, quantity: item.quantity, note: item.note })));
    const money = applyMoney(lines, {
      version,
      orderType: current.orderType,
      items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
      customer: current.customer ?? null,
      discountMode: current.discountMode || "amount",
      discountInput: Number(current.discountInput) || 0,
      extraCharge: Number(current.extraCharge) || 0,
      payments,
      kitchenNote: current.kitchenNote || "",
      printKot: current.printKot === true,
      tableLabel: current.tableLabel || "",
    }, settings.parcelCharge, settings.taxRate);
    if (money.amountPaid + 0.001 < money.grandTotal) {
      throw new ApiError(400, `Still due ₹${money.balanceDue.toFixed(2)}. Take the full payment before placing the order.`);
    }

    const stockReads = [];
    for (const line of lines) {
      const stockRef = db().collection("inventory").doc(line.productId);
      stockReads.push({ line, stockRef, stock: await tx.get(stockRef) });
    }
    const packagingReads = [];
    if (current.orderType === "TAKEAWAY") {
      for (const [packagingId, parts] of usageDemand(lines)) {
        const packagingRef = db().collection("packaging").doc(packagingId);
        packagingReads.push({ packagingId, parts, packagingRef, packaging: await tx.get(packagingRef) });
      }
    }
    const customerRef = money.customer?.mobile ? db().collection("customers").doc(money.customer.mobile) : null;
    const customer = customerRef ? await tx.get(customerRef) : null;
    const day = businessDate(new Date());
    const summaryRef = db().collection("dailyCounters").doc(day);
    const summary = await tx.get(summaryRef);

    const now = Timestamp.now();
    for (const entry of packagingReads) {
      const data = entry.packaging.data() || {};
      const name = String(data.name || entry.packagingId);
      const unit = data.baseUnit === "g" || data.baseUnit === "ml" || data.baseUnit === "pcs"
        ? data.baseUnit
        : data.unit === "g" || data.unit === "ml" ? data.unit : "pcs";
      let required = 0;
      try {
        required = requiredBase(entry.parts, unit);
      } catch (error) {
        throw new ApiError(400, `${name}: ${error instanceof Error ? error.message : "Check the stock unit."}`);
      }
      const available = entry.packaging.exists ? roundStock(Math.max(0, Number(data.availableQty) || 0)) : 0;
      const next = roundStock(Math.max(0, available - required));
      const lowAt = roundStock(Math.max(0, Number(data.lowStockAt ?? (unit === "pcs" ? 10 : 100))));
      const shown = Math.max(0, Math.min(3, Number(data.lowStockBills) || 0));
      const lowStockBills = next > lowAt || available > lowAt ? 0 : Math.min(3, shown + 1);
      tx.set(entry.packagingRef, { availableQty: next, lowStockBills, updatedAt: now }, { merge: true });
    }
    for (const entry of stockReads) {
      if (entry.stock.exists && entry.stock.data()?.trackStock === true) {
        const onHand = Number(entry.stock.data()?.onHand) || 0;
        if (onHand < entry.line.quantity) throw new ApiError(400, `${entry.line.name} does not have enough stock.`);
        tx.set(entry.stockRef, { onHand: onHand - entry.line.quantity, updatedAt: now }, { merge: true });
      }
    }
    const saved = {
      ...current,
      ...money,
      status: "PAID",
      version: Number(current.version) + 1,
      completedAt: now,
      updatedAt: now,
      lockedBy: "",
    };
    tx.set(ref, saved);

    money.payments.forEach((payment, index) => {
      tx.set(db().collection("payments").doc(`${id}-${index}`), {
        billId: id,
        billNumber: current.billNumber,
        method: payment.method,
        amount: payment.amount,
        reference: payment.reference || "",
        status: "RECORDED",
        cashierId: uid,
        createdAt: now,
      });
    });

    tx.set(db().collection("orders").doc(id), {
      billId: id,
      billNumber: current.billNumber,
      status: "COMPLETED",
      items: money.items,
      orderType: money.orderType,
      kitchenNote: money.kitchenNote,
      createdBy: uid,
      createdAt: current.createdAt,
      completedAt: now,
    });

    if (customerRef && money.customer?.mobile) {
      const previous = customer?.data();
      tx.set(customerRef, {
        name: money.customer.name || previous?.name || "",
        mobile: money.customer.mobile,
        totalOrders: Number(previous?.totalOrders || 0) + 1,
        totalSpent: round2(Number(previous?.totalSpent || 0) + money.grandTotal),
        createdAt: previous?.createdAt || now,
        updatedAt: now,
      });
    }

    const share = appliedTender(money.payments, money.grandTotal);
    tx.set(summaryRef, addSummary(summary.data(), {
      bills: 1,
      amount: money.grandTotal,
      discount: money.discount,
      cash: share.CASH,
      card: share.CARD,
      upi: share.UPI,
      cancelled: 0,
    }, lines));

    tx.set(db().collection("auditLogs").doc(), { action: "BILL_PAID", billId: id, billNumber: current.billNumber, actorId: uid, actorName: name, amount: money.grandTotal, createdAt: now });
    return present(ref.id, saved);
  });
}

export async function cancelBill(id: string, uid: string, role: StaffRole, version: number, reason: string) {
  const ref = bills().doc(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { id };
    const current = snap.data()!;
    if (Number(current.version) !== version) throw new ApiError(409, "This bill changed on another screen. Reload it and try again.");
    if (current.status === "PAID" && role !== "admin") throw new ApiError(403, "Only an admin can cancel a paid bill.");
    if (current.status !== "PAID" && role !== "admin" && current.createdBy !== uid) throw new ApiError(403, "You cannot cancel this bill.");

    const now = Timestamp.now();
    const payments = (current.payments || []) as BillPayment[];
    if (current.status === "PAID") {
      const day = businessDate(current.completedAt?.toDate?.() || now.toDate());
      const summaryRef = db().collection("dailyCounters").doc(day);
      const summary = await tx.get(summaryRef);
      tx.set(summaryRef, addSummary(summary.data(), {
        bills: -1,
        amount: -Number(current.grandTotal || 0),
        discount: -Number(current.discount || 0),
        cash: -payments.filter((payment) => payment.method === "CASH").reduce((sum, payment) => sum + payment.amount, 0),
        card: -payments.filter((payment) => payment.method === "CARD").reduce((sum, payment) => sum + payment.amount, 0),
        upi: -payments.filter((payment) => payment.method === "UPI").reduce((sum, payment) => sum + payment.amount, 0),
        cancelled: 0,
      }, current.items || []));
    }

    tx.delete(ref);
    tx.delete(db().collection("orders").doc(id));
    payments.forEach((_payment, index) => {
      tx.delete(db().collection("payments").doc(`${id}-${index}`));
    });
    return { id, billNumber: current.billNumber };
  });
}

export async function markPrint(id: string, uid: string, role: StaffRole, patch: { billPrintStatus?: string; kotPrintStatus?: string }) {
  const ref = bills().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "Bill not found.");
  const current = snap.data()!;
  if (role !== "admin" && current.createdBy !== uid) throw new ApiError(403, "You cannot update this bill.");
  const now = new Date().toISOString();
  const next: DocumentData = { updatedAt: Timestamp.now() };
  if (patch.billPrintStatus) {
    next.billPrintStatus = patch.billPrintStatus;
    if (patch.billPrintStatus !== "failed") next.billPrintedAt = now;
  }
  if (patch.kotPrintStatus) {
    next.kotPrintStatus = patch.kotPrintStatus;
    if (patch.kotPrintStatus !== "failed") next.kotPrintedAt = now;
  }
  await ref.set(next, { merge: true });
  const saved = await ref.get();
  return present(saved.id, saved.data()!);
}

export async function myDraft(uid: string) {
  const snap = await bills().where("status", "==", "DRAFT").limit(20).get();
  const docs = snap.docs.sort((a, b) => String(b.data().createdAt?.toDate?.() || "").localeCompare(String(a.data().createdAt?.toDate?.() || "")));
  const mine = docs.find((doc) => doc.data().createdBy === uid);
  const open = mine || docs[0];
  return open ? present(open.id, open.data()) : null;
}

function appliedTender(payments: BillPayment[], grandTotal: number) {
  let remaining = grandTotal;
  const take = (method: BillPayment["method"]) => {
    const offered = payments.filter((payment) => payment.method === method).reduce((sum, payment) => sum + payment.amount, 0);
    const applied = Math.min(offered, Math.max(0, remaining));
    remaining = round2(remaining - applied);
    return round2(applied);
  };
  return { CASH: take("CASH"), CARD: take("CARD"), UPI: take("UPI") };
}
