import { serviceLines, type SaleRecord } from "./billing";
import { inr } from "./money";
import { OUTLET } from "./outlet";
import {
  canUseBluetooth,
  loadPrinterConfig,
  sendPrinterLines,
  type PaperSize,
} from "./printer";

export type PrintKind = "bill" | "kot" | "both";
export type PrintResult = "printed" | "dialog" | "failed";

export interface PrintOutcome {
  bill?: PrintResult;
  kot?: PrintResult;
  error?: string;
}

function paymentLabel(sale: SaleRecord) {
  if (sale.splitMode) {
    return [
      sale.payments.cash ? `Cash ${inr(sale.payments.cash)}` : "",
      sale.payments.card ? `Card ${inr(sale.payments.card)}` : "",
      sale.payments.upi ? `UPI ${inr(sale.payments.upi)}` : "",
    ]
      .filter(Boolean)
      .join(", ");
  }
  if (sale.paymentMethod === "cash") return "Cash";
  if (sale.paymentMethod === "card") return "Card";
  return "UPI";
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function billLines(sale: SaleRecord) {
  const width = loadPrinterConfig().paper === "80mm" ? 48 : 32;
  const rule = "-".repeat(width);
  return [
    OUTLET.address,
    sale.number,
    when(sale.closedAt),
    sale.cashierName ? `Cashier: ${sale.cashierName}` : "",
    ...serviceLines(sale),
    sale.customerName ? `Customer: ${sale.customerName}` : "",
    sale.customerPhone ? `Mobile: ${sale.customerPhone}` : "",
    rule,
    ...sale.items.flatMap((item) => [
      item.name,
      `${item.quantity} x ${inr(item.price)} = ${inr(item.price * item.quantity)}`,
      item.note?.trim() ? `  ${item.note.trim()}` : "",
    ]),
    rule,
    `Subtotal: ${inr(sale.totals.subtotal)}`,
    sale.totals.parcel ? `Parcel: ${inr(sale.totals.parcel)}` : "",
    sale.totals.tax ? `Tax: ${inr(sale.totals.tax)}` : "",
    sale.totals.discount ? `Discount: -${inr(sale.totals.discount)}` : "",
    sale.totals.extra ? `Extra: ${inr(sale.totals.extra)}` : "",
    `TOTAL: ${inr(sale.totals.payable)}`,
    `Payment: ${paymentLabel(sale)}`,
    sale.changeDue ? `Change: ${inr(sale.changeDue)}` : "",
    "",
    "Thank you. Visit again.",
  ].filter((line) => line !== "");
}

export function kotLines(sale: SaleRecord) {
  const width = loadPrinterConfig().paper === "80mm" ? 48 : 32;
  const rule = "-".repeat(width);
  return [
    "KITCHEN ORDER",
    sale.kotNumber || `KOT-${sale.number.replace(/^ES-/, "")}`,
    `Order ${sale.number}`,
    when(sale.closedAt),
    ...serviceLines(sale),
    rule,
    ...sale.items.flatMap((item) => [
      `${item.quantity}  ${item.name}`,
      item.note?.trim() ? `  ${item.note.trim()}` : "",
    ]),
    sale.kitchenNote ? rule : "",
    sale.kitchenNote ? `Note: ${sale.kitchenNote}` : "",
  ].filter((line) => line !== "");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function browserHtml(title: string, sections: { heading: string; lines: string[] }[], paper: PaperSize) {
  const width = paper === "80mm" ? "72mm" : "54mm";
  const page = paper === "80mm" ? "80mm" : "58mm";
  const body = sections
    .map(
      (section) => `<section>
  <h1>${escapeHtml(OUTLET.legalName)}</h1>
  <h2>${escapeHtml(section.heading)}</h2>
  <pre>${escapeHtml(section.lines.join("\n"))}</pre>
</section>`
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { size: ${page} auto; margin: 2mm; }
  body { margin: 0 auto; width: ${width}; color: #000; background: #fff; font: 12px/1.35 ui-monospace, monospace; }
  h1, h2 { margin: 0 0 4px; font-size: 14px; text-align: center; }
  pre { margin: 0; white-space: pre-wrap; word-break: break-word; }
  section + section { margin-top: 8mm; padding-top: 4mm; border-top: 1px dashed #000; }
</style></head><body>
  ${body}
</body></html>`;
}

function openBrowserPrint(title: string, sections: { heading: string; lines: string[] }[], paper: PaperSize) {
  const frame = window.open("", `epic-${title}`, "width=420,height=720");
  if (!frame) throw new Error("The browser blocked the print window. Allow pop-ups for this counter, then retry.");
  frame.document.open();
  frame.document.write(browserHtml(title, sections, paper));
  frame.document.close();
  frame.focus();
  frame.print();
}

function sectionsFor(kind: PrintKind, sale: SaleRecord) {
  const bill = { heading: sale.number, lines: billLines(sale) };
  const kot = { heading: "KITCHEN ORDER", lines: kotLines(sale) };
  if (kind === "both") return [bill, kot];
  return kind === "kot" ? [kot] : [bill];
}

export async function printDocuments(kind: PrintKind, sale: SaleRecord): Promise<PrintOutcome> {
  const config = loadPrinterConfig();
  const sections = sectionsFor(kind, sale);
  const outcome: PrintOutcome = {};
  const mark = (result: PrintResult) => {
    if (kind !== "kot") outcome.bill = result;
    if (kind !== "bill") outcome.kot = result;
  };

  if (!config.deviceId || !canUseBluetooth()) {
    try {
      const title = kind === "both" ? `${sale.number} and KOT` : sections[0].heading;
      openBrowserPrint(title, sections, config.paper);
      mark("dialog");
    } catch (error) {
      mark("failed");
      outcome.error = error instanceof Error ? error.message : "The print window could not be opened.";
    }
    return outcome;
  }

  const lines = sections.flatMap((section, index) => (index === 0 ? section.lines : ["", "", ...section.lines]));
  try {
    await sendPrinterLines(lines.map((line) => `${line}\n`));
    mark("printed");
  } catch (error) {
    mark("failed");
    outcome.error = error instanceof Error ? error.message : "The printer did not respond.";
  }
  return outcome;
}
