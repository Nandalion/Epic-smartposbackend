"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { billItemCount, computeBill, toSale } from "@/lib/billing";
import { inr } from "@/lib/money";
import { whatsAppUrl } from "@/lib/receipt";
import SideCategories from "./SideCategories ";
import ProductsModule from "./ProductsModule";
import CartModule from "./CartModule";
import ConfirmDialog from "./ConfirmDialog";
import ReceiptDialog from "./ReceiptDialog";
import { lowStockAlert } from "@/lib/low-stock";
import { useRegister } from "./useRegister";

type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
};

export default function Dashboard() {
  const registerApi = useRegister();
  const {
    register,
    active,
    totals,
    receipt,
    setReceipt,
    preview,
    setPreview,
    notice,
    patchActive,
    addProduct,
    removeOne,
    removeLine,
    holdBill,
    openHeld,
    deleteHeld,
    clearActive,
    charge,
    placing,
    products,
    packaging,
    menuRefreshing,
    menuNotice,
    menuNoticeTone,
    refreshMenu,
    loadError,
    printNotice,
    setPrintNotice,
    updateSale,
  } = registerApi;

  const [activeCategoryId, setActiveCategoryId] = useState("burgers");
  const [cartOpen, setCartOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [switchTargetId, setSwitchTargetId] = useState<string | null>(null);

  const menuCategories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const product of products) {
      if (!seen.has(product.categoryId)) seen.set(product.categoryId, product.categoryName || product.categoryId);
    }
    return [...seen.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "en"));
  }, [products]);

  useEffect(() => {
    if (!menuCategories.length) return;
    if (menuCategories.some((category) => category.id === activeCategoryId)) return;
    setActiveCategoryId(menuCategories[0].id);
  }, [menuCategories, activeCategoryId]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const product of products) {
      map[product.categoryId] = (map[product.categoryId] ?? 0) + 1;
    }
    return map;
  }, [products]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "F2") {
        event.preventDefault();
        void holdBill();
      }
      if (event.key === "F3") {
        event.preventDefault();
        document.getElementById("product-search")?.focus();
      }
      if (event.key === "F8") {
        event.preventDefault();
        void charge();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [charge, holdBill]);

  if (loadError) {
    return <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-[#DC2626]">{loadError}</div>;
  }

  if (!register || !active || !totals) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-neutral-500">
        Opening register…
      </div>
    );
  }

  const shareBill = () => {
    if (!active.items.length) return;
    window.open(whatsAppUrl(toSale(active, false)), "_blank", "noopener,noreferrer");
  };

  const heldBills = register.bills.filter((bill) => bill.held);
  const switchTarget = heldBills.find((bill) => bill.id === switchTargetId) ?? null;

  const requestHeld = (billId: string) => {
    if (active.items.length > 0) {
      setSwitchTargetId(billId);
      return;
    }
    openHeld(billId, "clear");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {heldBills.length > 0 && (
      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-neutral-200 bg-white px-3 py-2">
        <p className="shrink-0 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          Held
        </p>
        {heldBills.map((bill) => {
          const count = billItemCount(bill);
          const total = computeBill(bill).payable;
          return (
            <div
              key={bill.id}
              className="flex shrink-0 items-center overflow-hidden rounded-lg border border-orange-200 bg-orange-50"
            >
              <button
                type="button"
                onClick={() => requestHeld(bill.id)}
                className="px-3 py-2 text-left text-sm font-semibold text-orange-800 hover:bg-orange-100"
              >
                Bill {bill.tabNumber}
                <span className="ml-2 text-xs font-medium">
                  {count} {count === 1 ? "item" : "items"} · {inr(total, 0)}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete Bill ${bill.tabNumber}`}
                title="Delete held bill"
                onClick={() =>
                  setConfirm({
                    title: `Delete Bill ${bill.tabNumber}?`,
                    message: "This held bill and its items will be removed.",
                    confirmLabel: "Delete bill",
                    action: () => deleteHeld(bill.id),
                  })
                }
                className="border-l border-orange-200 px-2 py-2 text-orange-700 hover:bg-red-100 hover:text-[#DC2626]"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
      )}

      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-3 overflow-x-hidden overflow-y-auto p-3 pb-24 md:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_minmax(200px,16rem)] md:overflow-hidden md:pb-3 lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(230px,20rem)] xl:grid-cols-[minmax(0,12.5rem)_minmax(0,1fr)_minmax(260px,22rem)]">
        <SideCategories
          activeId={activeCategoryId}
          counts={counts}
          categories={menuCategories}
          onSelect={(category) => setActiveCategoryId(category.id)}
        />
        <ProductsModule
          products={products as Product[]}
          categoryId={activeCategoryId}
          cart={active.items}
          refreshing={menuRefreshing}
          notice={menuNotice}
          noticeTone={menuNoticeTone}
          onRefresh={() => void refreshMenu()}
          onAdd={addProduct}
          onRemove={removeOne}
        />
        <div
          className={`${
            cartOpen ? "fixed inset-0 z-40 flex flex-col bg-white p-3" : "hidden"
          } min-h-0 min-w-0 overflow-hidden md:static md:z-auto md:flex md:bg-transparent md:p-0`}
        >
          <div className="mb-2 flex items-center justify-between md:hidden">
            <p className="text-base font-bold text-neutral-950">Bill {active.tabNumber}</p>
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="h-11 rounded-lg px-3 text-sm font-semibold text-neutral-600"
            >
              Close
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <CartModule
              bill={active}
              totals={totals}
              notice={notice}
              stockAlert={active.orderType === "take-away" ? lowStockAlert(products, packaging, active.items) : null}
              onPatch={patchActive}
              onAdd={addProduct}
              onRemove={removeOne}
              onRemoveLine={removeLine}
              onHold={holdBill}
              onClear={() => {
                if (!active.items.length && !active.customerName && !active.customerPhone) return;
                setConfirm({
                  title: `Clear Bill ${active.tabNumber}?`,
                  message: "Items, customer details, and payment on this bill will be removed.",
                  confirmLabel: "Clear bill",
                  action: clearActive,
                });
              }}
              placing={placing}
              onPlaceOrder={() => {
                void charge().then((saved) => {
                  if (saved) setCartOpen(false);
                });
              }}
              onShare={shareBill}
            />
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className={`${cartOpen ? "hidden" : "fixed"} inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-[#DC2626] px-4 py-2.5 text-white shadow-lg md:hidden`}
      >
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm font-semibold">
            {active.items.length
              ? active.items.map((item) => item.name).join(", ")
              : "Cart"}
          </span>
          <span className="block text-xs text-white/80">
            {billItemCount(active)} {billItemCount(active) === 1 ? "item" : "items"}
          </span>
        </span>
        <span className="shrink-0 text-base font-bold">{inr(totals.payable)}</span>
      </button>

      {switchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="switch-title"
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 id="switch-title" className="text-lg font-bold text-neutral-950">
              Open Bill {switchTarget.tabNumber}?
            </h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              Bill {active.tabNumber} is still open. Hold it or clear it before switching.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  openHeld(switchTarget.id, "hold");
                  setSwitchTargetId(null);
                }}
                className="rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Hold current bill
              </button>
              <button
                type="button"
                onClick={() => {
                  openHeld(switchTarget.id, "clear");
                  setSwitchTargetId(null);
                }}
                className="rounded-lg border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                Clear current bill
              </button>
              <button
                type="button"
                onClick={() => setSwitchTargetId(null)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-neutral-500 hover:bg-neutral-100"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.action();
            setConfirm(null);
          }}
        />
      )}

      {receipt && (
        <ReceiptDialog
          sale={receipt}
          printNotice={printNotice}
          onMarkPrint={updateSale}
          onClose={() => {
            setReceipt(null);
            setPrintNotice(null);
          }}
        />
      )}
      {preview && <ReceiptDialog sale={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
