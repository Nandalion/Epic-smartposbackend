"use client";

import { useEffect, useState } from "react";
import { serviceLines, type SalePrintPatch, type SaleRecord } from "@/lib/billing";
import { inr } from "@/lib/money";
import { OUTLET } from "@/lib/outlet";
import { printDocuments, type PrintKind } from "@/lib/print-jobs";
import { whatsAppUrl } from "@/lib/receipt";

interface ReceiptDialogProps {
  sale: SaleRecord;
  printNotice?: string | null;
  onClose: () => void;
  onMarkPrint?: (saleId: string, patch: SalePrintPatch) => void;
}

export default function ReceiptDialog({ sale, printNotice, onClose, onMarkPrint }: ReceiptDialogProps) {
  const [printError, setPrintError] = useState<string | null>(printNotice ?? null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (printNotice) setPrintError(printNotice);
  }, [printNotice]);

  const runPrint = async (kind: PrintKind) => {
    setBusy(true);
    setPrintError(null);
    const outcome = await printDocuments(kind, sale);
    if (sale.settled && onMarkPrint) {
      const now = new Date().toISOString();
      const patch: SalePrintPatch = {};
      if (outcome.bill === "printed" || outcome.bill === "dialog") {
        patch.billPrintStatus = outcome.bill;
        patch.billPrintedAt = now;
      } else if (outcome.bill === "failed") {
        patch.billPrintStatus = "failed";
      }
      if (outcome.kot === "printed" || outcome.kot === "dialog") {
        patch.kotPrintStatus = outcome.kot;
        patch.kotPrintedAt = now;
      } else if (outcome.kot === "failed") {
        patch.kotPrintStatus = "failed";
      }
      onMarkPrint(sale.id, patch);
    }
    setPrintError(outcome.error ?? null);
    setBusy(false);
  };
  const opened = new Date(sale.closedAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              {sale.settled ? "Payment received" : "Bill preview"}
            </p>
            <h2 id="receipt-title" className="text-lg font-bold text-neutral-950">
              {sale.number}
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              sale.settled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            }`}
          >
            {sale.settled ? "PAID" : "UNPAID"}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-4">
            <p className="text-center text-base font-extrabold tracking-wide">{OUTLET.legalName}</p>
            <p className="text-center text-xs text-neutral-500">{opened}</p>
            <p className="mt-1 text-center text-xs text-neutral-500">
              {serviceLines(sale).join(" · ")}
            </p>
            {sale.customerName && (
              <p className="mt-3 text-sm">
                <span className="text-neutral-500">Customer </span>
                {sale.customerName}
              </p>
            )}
            <ul className="mt-4 space-y-2 border-t border-dashed border-neutral-300 pt-3 text-sm">
              {sale.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    {item.name}
                    <span className="text-neutral-500"> × {item.quantity}</span>
                    {item.note?.trim() && <span className="mt-0.5 block text-xs text-neutral-500">{item.note.trim()}</span>}
                  </span>
                  <span className="shrink-0 text-right font-semibold tabular-nums">{inr(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-dashed border-neutral-300 pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Subtotal</dt>
                <dd>{inr(sale.totals.subtotal)}</dd>
              </div>
              {sale.totals.parcel > 0 && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Parcel charge</dt>
                  <dd>{inr(sale.totals.parcel)}</dd>
                </div>
              )}
              {sale.totals.tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Tax</dt>
                  <dd>{inr(sale.totals.tax)}</dd>
                </div>
              )}
              {sale.totals.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Discount</dt>
                  <dd>-{inr(sale.totals.discount)}</dd>
                </div>
              )}
              {sale.totals.extra > 0 && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Added charge</dt>
                  <dd>{inr(sale.totals.extra)}</dd>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-bold">
                <dt>Payable</dt>
                <dd>{inr(sale.totals.payable)}</dd>
              </div>
              {sale.changeDue > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Change</dt>
                  <dd className="font-semibold">{inr(sale.changeDue)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-4">
            <p className="text-center text-base font-extrabold tracking-wide">KITCHEN ORDER</p>
            <p className="text-center text-xs text-neutral-500">{sale.kotNumber}</p>
            <p className="mt-1 text-center text-xs text-neutral-500">
              Order {sale.number} · {serviceLines(sale).join(" · ")}
            </p>
            <ul className="mt-4 space-y-2 border-t border-dashed border-neutral-300 pt-3 text-sm">
              {sale.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>{item.name}</span>
                  <span className="font-semibold">× {item.quantity}</span>
                </li>
              ))}
            </ul>
            {sale.kitchenNote ? (
              <p className="mt-3 border-t border-dashed border-neutral-300 pt-3 text-sm">
                <span className="text-neutral-500">Note </span>
                {sale.kitchenNote}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t p-4 sm:grid-cols-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void runPrint("bill")}
            className="h-11 rounded-lg border border-neutral-300 px-3 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-40"
          >
            {sale.billPrintedAt ? "Reprint bill" : "Print bill"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runPrint("kot")}
            className="h-11 rounded-lg border border-neutral-300 px-3 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-40"
          >
            {sale.kotPrintStatus === "failed" ? "Retry KOT" : sale.kotPrintedAt ? "Reprint KOT" : "Print KOT"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runPrint("both")}
            className="h-11 rounded-lg border border-neutral-300 px-3 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-40"
          >
            Print both
          </button>
          <a
            href={whatsAppUrl(sale)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center rounded-lg border border-neutral-300 px-3 text-sm font-semibold hover:bg-neutral-50 sm:col-span-3"
          >
            WhatsApp
          </a>
          {printError && (
            <p className="col-span-2 text-sm text-[#DC2626] sm:col-span-3">{printError}</p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="col-span-2 h-11 rounded-lg bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 sm:col-span-3"
          >
            {sale.settled ? "Next sale" : "Back to bill"}
          </button>
        </div>
      </div>
    </div>
  );
}
