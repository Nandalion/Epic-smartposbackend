import { serviceLines, type SaleRecord } from "./billing";
import { inr } from "./money";
import { OUTLET } from "./outlet";
import { printDocuments } from "./print-jobs";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function orderLabel(sale: SaleRecord) {
  return serviceLines(sale).join(" · ");
}

function paymentLines(sale: SaleRecord) {
  if (sale.splitMode) {
    return [
      sale.payments.cash ? `Cash: ${inr(sale.payments.cash)}` : "",
      sale.payments.card ? `Card: ${inr(sale.payments.card)}` : "",
      sale.payments.upi ? `UPI: ${inr(sale.payments.upi)}` : "",
    ].filter(Boolean);
  }
  const label =
    sale.paymentMethod === "cash" ? "Cash" : sale.paymentMethod === "card" ? "Card" : "UPI";
  return [`${label}: ${inr(sale.amountReceived)}`];
}

export function receiptText(sale: SaleRecord) {
  const lines = [
    `*${OUTLET.legalName}*`,
    OUTLET.subtitle,
    OUTLET.address,
    OUTLET.phone ? `Phone: ${OUTLET.phone}` : "",
    "------------------------------",
    `Invoice: ${sale.number}`,
    orderLabel(sale),
    sale.customerName ? `Customer: ${sale.customerName}` : "",
    sale.customerPhone ? `Mobile: ${sale.customerPhone}` : "",
    sale.settled ? "Status: PAID" : "Status: UNPAID",
    "------------------------------",
    ...sale.items.flatMap((item) => [
      `${item.name}  x${item.quantity}  ${inr(item.price * item.quantity)}`,
      item.note?.trim() ? `  ${item.note.trim()}` : "",
    ]),
    "------------------------------",
    `Subtotal: ${inr(sale.totals.subtotal)}`,
    sale.totals.parcel ? `Parcel: ${inr(sale.totals.parcel)}` : "",
    sale.totals.tax ? `Tax: ${inr(sale.totals.tax)}` : "",
    sale.totals.discount ? `Discount: -${inr(sale.totals.discount)}` : "",
    sale.totals.extra ? `Extra: ${inr(sale.totals.extra)}` : "",
    sale.totals.roundOff ? `Round off: ${inr(sale.totals.roundOff)}` : "",
    `*AMOUNT PAYABLE: ${inr(sale.totals.payable)}*`,
    ...paymentLines(sale),
    sale.changeDue ? `Change: ${inr(sale.changeDue)}` : "",
    "------------------------------",
    "Thank you. Visit again.",
  ];

  return lines.filter(Boolean).join("\n");
}

export function whatsAppUrl(sale: SaleRecord) {
  const phone = /^\d{10}$/.test(sale.customerPhone) ? `91${sale.customerPhone}` : "";
  return `https://wa.me/${phone}?text=${encodeURIComponent(receiptText(sale))}`;
}

export function receiptHtml(sale: SaleRecord) {
  const rows = sale.items
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.name)}<br><span class="muted">${inr(item.price)} × ${item.quantity}</span>${item.note?.trim() ? `<br><span class="muted">${escapeHtml(item.note.trim())}</span>` : ""}</td>
        <td class="right">${inr(item.price * item.quantity)}</td>
      </tr>`
    )
    .join("");

  const meta = [
    OUTLET.address,
    OUTLET.phone ? `Phone ${escapeHtml(OUTLET.phone)}` : "",
    OUTLET.fssai ? `FSSAI ${escapeHtml(OUTLET.fssai)}` : "",
  ]
    .filter(Boolean)
    .map((line) => `<p class="center muted">${line}</p>`)
    .join("");

  const customer = [
    sale.customerName ? `Customer: ${escapeHtml(sale.customerName)}` : "",
    sale.customerPhone ? `Mobile: ${escapeHtml(sale.customerPhone)}` : "",
  ]
    .filter(Boolean)
    .map((line) => `<p>${line}</p>`)
    .join("");

  const when = new Date(sale.closedAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(sale.number)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; color: #111; font-family: "Segoe UI", Arial, sans-serif; }
    .receipt { width: 80mm; margin: 0 auto; padding: 10px 12px 18px; }
    h1 { margin: 0; text-align: center; font-size: 18px; letter-spacing: 0.04em; }
    p { margin: 2px 0; font-size: 12px; }
    .center { text-align: center; }
    .muted { color: #444; }
    .rule { border: none; border-top: 1px dashed #999; margin: 8px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { font-size: 12px; vertical-align: top; padding: 4px 0; }
    .right { text-align: right; white-space: nowrap; font-weight: 600; }
    .total { font-size: 16px; font-weight: 800; }
    .stamp { text-align: center; font-weight: 800; letter-spacing: 0.12em; margin-top: 8px; }
    @page { margin: 8mm; }
  </style>
</head>
<body>
  <article class="receipt">
    <h1>${escapeHtml(OUTLET.legalName)}</h1>
    <p class="center muted">${escapeHtml(OUTLET.subtitle)}</p>
    ${meta}
    <hr class="rule" />
    <p><strong>${escapeHtml(sale.number)}</strong></p>
    <p>${escapeHtml(when)} · ${escapeHtml(orderLabel(sale))}</p>
    ${customer}
    <hr class="rule" />
    <table>${rows}</table>
    <hr class="rule" />
    <table>
      <tr><td>Subtotal</td><td class="right">${inr(sale.totals.subtotal)}</td></tr>
      ${sale.totals.parcel ? `<tr><td>Parcel charges</td><td class="right">${inr(sale.totals.parcel)}</td></tr>` : ""}
      ${sale.totals.tax ? `<tr><td>Tax</td><td class="right">${inr(sale.totals.tax)}</td></tr>` : ""}
      ${sale.totals.discount ? `<tr><td>Discount</td><td class="right">-${inr(sale.totals.discount)}</td></tr>` : ""}
      ${sale.totals.extra ? `<tr><td>Added charge</td><td class="right">${inr(sale.totals.extra)}</td></tr>` : ""}
      ${sale.totals.roundOff ? `<tr><td>Round off</td><td class="right">${inr(sale.totals.roundOff)}</td></tr>` : ""}
      <tr><td class="total">Amount payable</td><td class="right total">${inr(sale.totals.payable)}</td></tr>
    </table>
    <hr class="rule" />
    ${paymentLines(sale).map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    ${sale.changeDue ? `<p>Change to return: <strong>${inr(sale.changeDue)}</strong></p>` : ""}
    <p class="stamp">${sale.settled ? "PAID" : "UNPAID"}</p>
    <hr class="rule" />
    <p class="center">Thank you. Visit again.</p>
  </article>
</body>
</html>`;
}

export async function printReceipt(sale: SaleRecord) {
  const outcome = await printDocuments("bill", sale);
  if (outcome.error || outcome.bill === "failed") {
    throw new Error(outcome.error || "The bill was not printed.");
  }
  return true;
}
