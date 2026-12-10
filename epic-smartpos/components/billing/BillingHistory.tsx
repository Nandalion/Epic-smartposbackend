"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/Header";
import ReceiptDialog from "@/components/dashboard/ReceiptDialog";
import { billItemCount, serviceLines, type SalePrintPatch, type SaleRecord } from "@/lib/billing";
import { billToSale } from "@/lib/api/mapBill";
import { fetchPaidBills, savePrintStatus } from "@/lib/api/pos";
import { inr } from "@/lib/money";

function localDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function saleDate(iso: string) {
  return localDate(new Date(iso));
}

function paymentLabel(sale: SaleRecord) {
  if (sale.splitMode) return "Split";
  if (sale.paymentMethod === "cash") return "Cash";
  if (sale.paymentMethod === "card") return "Card";
  return "UPI";
}

export default function BillingHistory() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [openSale, setOpenSale] = useState<SaleRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchPaidBills(fromDate, toDate)
      .then((bills) => {
        if (!cancelled) setSales(bills.map(billToSale));
      })
      .catch(() => {
        if (!cancelled) setSales([]);
      });
    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate]);

  const bills = useMemo(
    () =>
      sales
        .filter((sale) => {
          if (!sale.settled) return false;
          const day = saleDate(sale.closedAt);
          if (fromDate && day < fromDate) return false;
          if (toDate && day > toDate) return false;
          return true;
        })
        .sort((a, b) => b.closedAt.localeCompare(a.closedAt)),
    [sales, fromDate, toDate]
  );

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-neutral-100">
      <Header />
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-700 hover:bg-neutral-100"
              aria-label="Back to register"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h2 className="text-lg font-bold text-neutral-950">Bill history</h2>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-neutral-500" htmlFor="bill-from">
              From
              <input
                id="bill-from"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1 block h-11 rounded-lg border border-neutral-200 bg-white px-3 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
              />
            </label>
            <label className="text-xs font-semibold text-neutral-500" htmlFor="bill-to">
              To
              <input
                id="bill-to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="mt-1 block h-11 rounded-lg border border-neutral-200 bg-white px-3 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
              />
            </label>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
          {bills.length === 0 ? (
            <p className="py-20 text-center text-sm text-neutral-500">No bills in this date range.</p>
          ) : (
            <ul className="mx-auto flex max-w-3xl flex-col gap-2">
              {bills.map((sale) => (
                <li key={sale.id}>
                  <button
                    type="button"
                    onClick={() => setOpenSale(sale)}
                    className="flex w-full items-center gap-4 rounded-2xl bg-white px-4 py-4 text-left shadow-sm hover:bg-neutral-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-base font-bold text-neutral-950">{sale.number}</span>
                        <span className="text-sm text-neutral-500">
                          {new Date(sale.closedAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-neutral-600">
                        {billItemCount(sale)} {billItemCount(sale) === 1 ? "item" : "items"}
                        {" · "}
                        {serviceLines(sale).join(" · ")}
                        {" · "}
                        {paymentLabel(sale)}
                        {sale.customerName ? ` · ${sale.customerName}` : ""}
                      </span>
                      <span className="mt-1 block truncate text-xs text-neutral-400">
                        {sale.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-lg font-bold text-[#DC2626]">
                      {inr(sale.totals.payable, 0)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {openSale && (
        <ReceiptDialog
          sale={openSale}
          onClose={() => setOpenSale(null)}
          onMarkPrint={(saleId, patch: SalePrintPatch) => {
            void savePrintStatus(saleId, patch);
            setSales((current) => current.map((sale) => (sale.id === saleId ? { ...sale, ...patch } : sale)));
            setOpenSale((current) => (current && current.id === saleId ? { ...current, ...patch } : current));
          }}
        />
      )}
    </main>
  );
}
