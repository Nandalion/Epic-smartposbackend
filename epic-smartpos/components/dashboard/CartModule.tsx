"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import {
  amountTendered,
  billItemCount,
  type BillDraft,
  type BillTotals,
  type PaymentMethod,
} from "@/lib/billing";
import { inr, toAmount } from "@/lib/money";
import {
  Banknote,
  Check,
  CreditCard,
  Eye,
  EyeOff,
  MessageCircle,
  Minus,
  Pause,
  Pencil,
  Plus,
  ShoppingBag,
  Smartphone,
  Split,
  Trash2,
  UserRound,
  Utensils,
  X,
} from "lucide-react";

interface CartModuleProps {
  bill: BillDraft;
  totals: BillTotals;
  notice: string | null;
  stockAlert?: string | null;
  onPatch: (patch: Partial<BillDraft>) => void;
  onAdd: (product: Product) => void;
  onRemove: (productId: string) => void;
  onRemoveLine: (productId: string) => void;
  onHold: () => void;
  onClear: () => void;
  onPlaceOrder: () => void;
  onShare: () => void;
  placing?: boolean;
}

const METHODS = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "upi", label: "UPI", icon: Smartphone },
] as const;

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40";

export default function CartModule({
  bill,
  totals,
  notice,
  stockAlert = null,
  onPatch,
  onAdd,
  onRemove,
  onRemoveLine,
  onHold,
  onClear,
  onPlaceOrder,
  onShare,
  placing = false,
}: CartModuleProps) {
  const tendered = amountTendered(bill);
  const due = Math.max(0, totals.payable - tendered);
  const changeDue = Math.max(0, tendered - totals.payable);
  const itemCount = billItemCount(bill);
  const hasCustomer = Boolean(bill.customerName || bill.customerPhone);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState(bill.customerName);
  const [draftPhone, setDraftPhone] = useState(bill.customerPhone);
  const [customerError, setCustomerError] = useState<string | null>(null);
  const customerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(bill.customerName);
    setDraftPhone(bill.customerPhone);
    setCustomerError(null);
    setCustomerOpen(false);
  }, [bill.id, bill.customerName, bill.customerPhone]);

  useEffect(() => {
    if (!customerOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!customerRef.current?.contains(event.target as Node)) setCustomerOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [customerOpen]);

  const selectMethod = (method: PaymentMethod) => {
    onPatch({
      paymentMethod: method,
      splitMode: false,
      amountReceived: method === "cash" ? 0 : totals.payable,
      payments: { cash: 0, card: 0, upi: 0 },
    });
  };

  const saveCustomer = () => {
    const phone = draftPhone.replace(/\D/g, "").slice(0, 10);
    if (phone && phone.length !== 10) {
      setCustomerError("Enter a 10-digit mobile number, or leave it blank.");
      return;
    }
    onPatch({ customerName: draftName.trim(), customerPhone: phone });
    setCustomerOpen(false);
  };

  const removeCustomer = () => {
    setDraftName("");
    setDraftPhone("");
    setCustomerError(null);
    onPatch({ customerName: "", customerPhone: "" });
    setCustomerOpen(false);
  };

  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 max-w-full flex-col overflow-x-hidden rounded-2xl bg-white shadow-sm">
      <div className="shrink-0 px-3 pt-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-neutral-950">Bill {bill.tabNumber}</p>
            {hasCustomer && (
              <p className="truncate text-xs text-neutral-500">
                {bill.customerName || "Customer"}
                {bill.customerPhone ? ` · ${bill.customerPhone}` : ""}
              </p>
            )}
          </div>

          <div className="flex shrink-0 rounded-lg bg-neutral-100 p-0.5">
            <button
              type="button"
              title="Dine in"
              aria-label="Dine in"
              onClick={() => onPatch({ orderType: "dine-in" })}
              className={`flex h-8 w-8 items-center justify-center rounded-md ${
                bill.orderType === "dine-in" ? "bg-[#DC2626] text-white" : "text-neutral-600"
              }`}
            >
              <Utensils size={16} />
            </button>
            <button
              type="button"
              title="Take away"
              aria-label="Take away"
              onClick={() => onPatch({ orderType: "take-away", tableLabel: "" })}
              className={`flex h-8 w-8 items-center justify-center rounded-md ${
                bill.orderType === "take-away" ? "bg-[#DC2626] text-white" : "text-neutral-600"
              }`}
            >
              <ShoppingBag size={16} />
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <p className="text-xs text-neutral-500">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
          <div className="relative flex items-center" ref={customerRef}>
            <button
              type="button"
              title="Hold bill"
              aria-label="Hold bill"
              disabled={!bill.items.length}
              onClick={onHold}
              className={iconButton}
            >
              <Pause size={18} />
            </button>
            <button
              type="button"
              title="Customer details"
              aria-label="Customer details"
              onClick={() => setCustomerOpen((open) => !open)}
              className={`${iconButton} ${hasCustomer ? "text-[#DC2626]" : ""}`}
            >
              <UserRound size={18} />
            </button>
            <button
              type="button"
              title="Share bill on WhatsApp"
              aria-label="Share bill on WhatsApp"
              disabled={!bill.items.length}
              onClick={onShare}
              className={iconButton}
            >
              <MessageCircle size={18} />
            </button>
            <button
              type="button"
              title="Clear bill"
              aria-label="Clear bill"
              disabled={!bill.items.length && !hasCustomer}
              onClick={onClear}
              className={`${iconButton} hover:bg-red-50 hover:text-[#DC2626]`}
            >
              <Trash2 size={18} />
            </button>

            {customerOpen && (
              <div className="absolute right-0 top-11 z-20 w-64 rounded-xl border border-neutral-200 bg-white p-3 shadow-lg">
                <p className="mb-2 text-sm font-semibold text-neutral-950">Customer</p>
                <input
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  placeholder="Name"
                  className="mb-2 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
                <input
                  value={draftPhone}
                  inputMode="numeric"
                  onChange={(event) => setDraftPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="Mobile"
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
                {customerError && <p className="mt-1 text-xs text-[#DC2626]">{customerError}</p>}
                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={removeCustomer}
                    className="text-xs font-semibold text-neutral-500 hover:text-[#DC2626]"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={saveCustomer}
                    className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        {bill.orderType === "dine-in" && (
          <label className="mt-3 block text-xs font-semibold text-neutral-500">
            Table number
            <input
              value={bill.tableLabel}
              placeholder="Table"
              onChange={(event) => onPatch({ tableLabel: event.target.value })}
              className="mt-1 h-11 w-full rounded-lg border border-neutral-200 px-3 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
            />
          </label>
        )}
      </div>

      {stockAlert && (
        <p className="mx-3 mt-2 shrink-0 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">{stockAlert}</p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {bill.items.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-500">Tap a product to add it.</p>
        ) : (
          <ul>
            {bill.items.map((item) => (
              <li key={item.id} className="border-b border-neutral-100 py-1 last:border-0">
                <div className="flex items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold leading-tight text-neutral-950">{item.name}</p>
                    <p className="text-[11px] leading-tight text-neutral-500">{inr(item.price, 0)} each</p>
                  </div>
                  <p className="shrink-0 text-right text-xs font-semibold tabular-nums text-neutral-950">
                    {inr(item.price * item.quantity, 0)}
                  </p>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      title="Item note"
                      aria-label={`Note for ${item.name}`}
                      onClick={() => setNoteItemId((current) => (current === item.id ? null : item.id))}
                      className={`flex h-7 w-7 items-center justify-center rounded-md hover:bg-neutral-100 ${
                        item.note?.trim() ? "text-[#DC2626]" : "text-neutral-500"
                      }`}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove one ${item.name}`}
                      onClick={() => onRemove(item.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-100 hover:bg-neutral-200"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-4 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${item.name}`}
                      onClick={() => onAdd(item)}
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DC2626] text-white hover:bg-red-700"
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => onRemoveLine(item.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
                {item.note?.trim() && noteItemId !== item.id && (
                  <p className="mt-1 text-xs text-neutral-600">{item.note}</p>
                )}
                {noteItemId === item.id && (
                  <div className="mt-1 flex gap-1">
                    <input
                      autoFocus
                      value={item.note || ""}
                      placeholder="Add a note"
                      maxLength={80}
                      onChange={(event) =>
                        onPatch({
                          items: bill.items.map((line) =>
                            line.id === item.id ? { ...line, note: event.target.value } : line
                          ),
                        })
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && item.note?.trim()) setNoteItemId(null);
                      }}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-neutral-200 px-2 text-xs outline-none focus:border-[#DC2626]"
                    />
                    <button
                      type="button"
                      title="Save note"
                      aria-label={`Save note for ${item.name}`}
                      disabled={!item.note?.trim()}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setNoteItemId(null)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                    >
                      <Check size={14} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {bill.items.length > 0 && (
      <div className="shrink-0 space-y-2 border-t border-neutral-100 px-3 py-2 text-xs">
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              title={bill.summaryOpen ? "Hide summary" : "Show summary"}
              aria-expanded={bill.summaryOpen}
              onClick={() => onPatch({ summaryOpen: !bill.summaryOpen })}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
            >
              {bill.summaryOpen ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <div className="min-w-0 text-right">
              <p className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">Grand total</p>
              <p className="truncate text-lg font-bold leading-none text-[#DC2626] tabular-nums">{inr(totals.payable)}</p>
            </div>
          </div>

          {bill.summaryOpen && (
            <div className="mt-1.5 space-y-1">
              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">Subtotal</span>
                <span className="shrink-0 font-semibold tabular-nums">{inr(totals.subtotal)}</span>
              </div>
              {totals.parcel > 0 && (
                <div className="flex justify-between gap-3">
                  <span className="text-neutral-500">Parcel charge</span>
                  <span className="shrink-0 font-semibold tabular-nums">{inr(totals.parcel)}</span>
                </div>
              )}
              {totals.tax > 0 && (
                <div className="flex justify-between gap-3">
                  <span className="text-neutral-500">Tax</span>
                  <span className="shrink-0 font-semibold tabular-nums">{inr(totals.tax)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="text-neutral-500">Discount</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={bill.discountMode === "amount" ? "Discount in rupees" : "Discount in percent"}
                    onClick={() =>
                      onPatch({
                        discountMode: bill.discountMode === "amount" ? "percent" : "amount",
                        discountInput: 0,
                      })
                    }
                    className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-bold"
                  >
                    {bill.discountMode === "amount" ? "₹" : "%"}
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={bill.discountInput || ""}
                    placeholder="0"
                    onChange={(event) => {
                      const value = toAmount(event.target.value);
                      onPatch({
                        discountInput: bill.discountMode === "percent" ? Math.min(100, value) : value,
                      });
                    }}
                    className="h-7 w-16 rounded-md border border-neutral-200 px-2 text-right text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 text-neutral-500">Added charge</span>
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  value={bill.extraCharge || ""}
                  placeholder="0"
                  onChange={(event) => onPatch({ extraCharge: toAmount(event.target.value) })}
                  className="h-7 w-16 rounded-md border border-neutral-200 px-2 text-right text-xs tabular-nums"
                />
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount applied</span>
                  <span>-{inr(totals.discount)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Payment</p>
            <button
              type="button"
              title={bill.splitMode ? "Single payment" : "Split payment"}
              aria-pressed={bill.splitMode}
              onClick={() =>
                onPatch({
                  splitMode: !bill.splitMode,
                  amountReceived: 0,
                  payments: { cash: 0, card: 0, upi: 0 },
                })
              }
              className={`flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-semibold ${
                bill.splitMode ? "bg-red-50 text-[#DC2626]" : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <Split size={14} />
              Split
            </button>
          </div>

          {bill.splitMode ? (
            <div className="space-y-1.5">
              {METHODS.map((method) => {
                const Icon = method.icon;
                return (
                  <label key={method.id} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Icon size={15} />
                      {method.label}
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={bill.payments[method.id] || ""}
                      placeholder="0"
                      onChange={(event) =>
                        onPatch({
                          payments: { ...bill.payments, [method.id]: toAmount(event.target.value) },
                        })
                      }
                      className="h-7 w-20 rounded-md border border-neutral-200 px-2 text-right text-xs"
                    />
                  </label>
                );
              })}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                {METHODS.map((method) => {
                  const Icon = method.icon;
                  const selected = bill.paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => selectMethod(method.id)}
                      className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold ${
                        selected ? "bg-[#DC2626] text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                      }`}
                    >
                      <Icon size={15} />
                      {method.label}
                    </button>
                  );
                })}
              </div>
              {bill.paymentMethod === "cash" && (
                <div className="mt-1 flex gap-1">
                  <input
                    type="number"
                    min="0"
                    value={bill.amountReceived || ""}
                    placeholder="Cash received"
                    onChange={(event) => onPatch({ amountReceived: toAmount(event.target.value) })}
                    className="h-8 min-w-0 flex-1 rounded-md border border-neutral-200 px-2 text-xs outline-none focus:border-[#DC2626]"
                  />
                  <button
                    type="button"
                    title="Exact amount"
                    onClick={() => onPatch({ amountReceived: totals.payable })}
                    className="rounded-md bg-neutral-100 px-2 text-[11px] font-semibold hover:bg-neutral-200"
                  >
                    Exact
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {(bill.splitMode || bill.paymentMethod === "cash") && (
          <>
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Paid</span>
              <span className="shrink-0 font-semibold tabular-nums">{inr(tendered)}</span>
            </div>
            {due > 0 ? (
              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">Balance due</span>
                <span className="shrink-0 font-semibold tabular-nums text-[#DC2626]">{inr(due)}</span>
              </div>
            ) : (
              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">Change</span>
                <span className="shrink-0 font-semibold tabular-nums text-emerald-700">{inr(changeDue)}</span>
              </div>
            )}
          </>
        )}

        <label className="block text-[11px] font-semibold text-neutral-500">
          Kitchen note
          <input
            value={bill.kitchenNote}
            placeholder="Optional, for the KOT"
            onChange={(event) => onPatch({ kitchenNote: event.target.value })}
            className="mt-0.5 h-8 w-full rounded-md border border-neutral-200 px-2 text-xs font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
          />
        </label>
        {notice && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[#DC2626]">{notice}</p>}

        <button
          type="button"
          onClick={onPlaceOrder}
          disabled={placing || !bill.items.length}
          title="Place order (F8)"
          className="h-10 w-full rounded-lg bg-[#DC2626] text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {placing ? "Placing order…" : `Place Order · ${inr(totals.payable)}`}
        </button>
      </div>
      )}
    </aside>
  );
}
