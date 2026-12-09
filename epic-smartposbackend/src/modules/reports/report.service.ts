import { db } from "../../config/firebase";
import { businessDate } from "../../utils/serialize";

interface Summary {
  bills?: number;
  amount?: number;
  discount?: number;
  cash?: number;
  card?: number;
  upi?: number;
  cancelled?: number;
  products?: Record<string, { name: string; quantity: number; amount: number }>;
}

function inRange(day: string, from?: string, to?: string) {
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

async function summaries(from?: string, to?: string) {
  const snap = await db().collection("dailyCounters").get();
  return snap.docs
    .filter((doc) => doc.id !== "sequence" && inRange(doc.id, from, to))
    .map((doc) => ({ day: doc.id, ...(doc.data() as Summary) }));
}

interface Totals {
  bills: number;
  amount: number;
  discount: number;
  cash: number;
  card: number;
  upi: number;
  cancelled: number;
}

function totals(rows: Summary[]): Totals {
  return rows.reduce<Totals>(
    (sum, row) => ({
      bills: sum.bills + Number(row.bills || 0),
      amount: sum.amount + Number(row.amount || 0),
      discount: sum.discount + Number(row.discount || 0),
      cash: sum.cash + Number(row.cash || 0),
      card: sum.card + Number(row.card || 0),
      upi: sum.upi + Number(row.upi || 0),
      cancelled: sum.cancelled + Number(row.cancelled || 0),
    }),
    { bills: 0, amount: 0, discount: 0, cash: 0, card: 0, upi: 0, cancelled: 0 }
  );
}

export async function dashboard() {
  const today = businessDate();
  const rows = await summaries(today, today);
  const held = await db().collection("bills").where("status", "==", "HELD").get();
  return { date: today, ...totals(rows), heldBills: held.size, pendingPayments: 0 };
}

export async function sales(from?: string, to?: string) {
  const rows = await summaries(from, to);
  return { ...totals(rows), days: rows.map(({ products: _products, ...row }) => row) };
}

export async function daily(day = businessDate()) {
  const rows = await summaries(day, day);
  return { date: day, ...totals(rows) };
}

export async function monthly(month = businessDate().slice(0, 7)) {
  const rows = (await summaries()).filter((row) => row.day.startsWith(month));
  return { month, ...totals(rows) };
}

export async function paymentMethods(from?: string, to?: string) {
  const sum = totals(await summaries(from, to));
  return { cash: sum.cash, card: sum.card, upi: sum.upi };
}

export async function topProducts(from?: string, to?: string) {
  const rows = await summaries(from, to);
  const products = new Map<string, { productId: string; name: string; quantity: number; amount: number }>();
  for (const row of rows) {
    for (const [productId, product] of Object.entries(row.products || {})) {
      const prev = products.get(productId) ?? { productId, name: product.name, quantity: 0, amount: 0 };
      prev.quantity += Number(product.quantity || 0);
      prev.amount += Number(product.amount || 0);
      products.set(productId, prev);
    }
  }
  return [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10);
}
