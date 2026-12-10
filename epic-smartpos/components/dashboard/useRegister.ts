"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import {
  amountTendered,
  computeBill,
  syncTender,
  toSale,
  type BillDraft,
  type PersistedRegister,
  type SalePrintPatch,
  type SaleRecord,
} from "@/lib/billing";
import { inr } from "@/lib/money";
import { ApiRequestError } from "@/lib/api/client";
import { billToDraft, billToSale, draftPatch, draftPayments } from "@/lib/api/mapBill";
import {
  completeBill,
  createDraft,
  fetchDraft,
  fetchHeld,
  fetchPackaging,
  fetchProducts,
  readMenuCache,
  writeMenuCache,
  holdBill as holdBillApi,
  removeHeld,
  resumeBill,
  cancelBill,
  savePrintStatus,
  updateBill,
} from "@/lib/api/pos";
import type { ApiBill, ApiProduct } from "@/lib/api/types";

function message(error: unknown) {
  if (error instanceof ApiRequestError) return error.message;
  return "The counter could not reach the billing server.";
}

function toMenuProducts(menu: ApiProduct[]): Product[] {
  return menu.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.image || "",
    categoryId: product.categoryId,
    categoryName: product.categoryName,
    active: product.isActive,
    parcelCharge: Number(product.parcelCharge) || 0,
    packagingUses: Array.isArray(product.packagingUses) ? product.packagingUses : [],
  }));
}

export function useRegister() {
  const [register, setRegister] = useState<PersistedRegister | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [packaging, setPackaging] = useState<Awaited<ReturnType<typeof fetchPackaging>>>([]);
  const [menuRefreshing, setMenuRefreshing] = useState(false);
  const [menuNotice, setMenuNotice] = useState<string | null>(null);
  const [menuNoticeTone, setMenuNoticeTone] = useState<"ok" | "error">("ok");
  const menuRefresh = useRef(false);
  const [receipt, setReceipt] = useState<SaleRecord | null>(null);
  const [preview, setPreview] = useState<SaleRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const charging = useRef(false);
  const [placing, setPlacing] = useState(false);
  const registerRef = useRef<PersistedRegister | null>(null);
  const summaries = useRef<Record<string, boolean>>({});
  const editGen = useRef(0);
  const syncTimer = useRef<number | null>(null);
  const flushTail = useRef(Promise.resolve());
  const closedBillIds = useRef(new Set<string>());

  const remember = useCallback((next: PersistedRegister | null) => {
    registerRef.current = next;
    setRegister(next);
  }, []);

  const replaceRegister = useCallback((draft: ApiBill | null, held: ApiBill[]) => {
    if (!draft) return;
    const bills = [
      syncTender(billToDraft(draft, false, summaries.current[draft.id] ?? true)),
      ...held.map((bill) => syncTender(billToDraft(bill, true, summaries.current[bill.id] ?? true))),
    ];
    remember({ nextNumber: draft.tabNumber + 1, activeId: draft.id, bills, sales: registerRef.current?.sales || [] });
  }, [remember]);

  const flush = useCallback(async () => {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    const run = flushTail.current.then(async () => {
      const current = registerRef.current;
      const active = current?.bills.find((bill) => bill.id === current.activeId);
      if (!current || !active || active.held || closedBillIds.current.has(active.id)) return active;
      const gen = editGen.current;
      let saved: ApiBill;
      try {
        saved = await updateBill(active.id, draftPatch(active));
      } catch (error) {
        const text = message(error);
        if (text !== "This bill changed on another screen. Reload it and try again.") throw error;
        const fresh = await fetchDraft();
        const open = registerRef.current?.bills.find((bill) => bill.id === registerRef.current?.activeId);
        if (!fresh || !open || fresh.id !== open.id || closedBillIds.current.has(open.id)) throw error;
        saved = await updateBill(open.id, { ...draftPatch(open), version: fresh.version });
      }
      setNotice((current) =>
        current === "This bill changed on another screen. Reload it and try again." ? null : current
      );
      const latest = registerRef.current;
      if (!latest || latest.activeId !== active.id || closedBillIds.current.has(active.id)) {
        return syncTender(billToDraft(saved, false, active.summaryOpen));
      }
      if (editGen.current !== gen) {
        remember({
          ...latest,
          bills: latest.bills.map((bill) => (bill.id === active.id ? { ...bill, version: saved.version } : bill)),
        });
        return syncTender(billToDraft(saved, false, active.summaryOpen));
      }
      const heldIds = latest.bills.filter((bill) => bill.held).map((bill) => bill.id);
      const draft = syncTender({ ...billToDraft(saved, false, active.summaryOpen), splitMode: active.splitMode });
      remember({
        ...latest,
        bills: [draft, ...latest.bills.filter((bill) => heldIds.includes(bill.id) && bill.id !== draft.id)],
      });
      return draft;
    });
    flushTail.current = run.then(() => undefined, () => undefined);
    return run;
  }, [remember]);

  const schedule = useCallback(() => {
    editGen.current += 1;
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      void flush().catch((error: unknown) => {
        const text = message(error);
        if (text === "A completed bill cannot be changed.") return;
        if (text === "This bill changed on another screen. Reload it and try again.") return;
        setNotice(text);
      });
    }, 400);
  }, [flush]);

  const refreshMenu = useCallback(async () => {
    if (menuRefresh.current) return;
    menuRefresh.current = true;
    setMenuRefreshing(true);
    setMenuNotice(null);
    try {
      const menu = await fetchProducts();
      const saved = readMenuCache();
      if (!Array.isArray(menu) || (menu.length === 0 && (saved?.length ?? 0) > 0)) {
        setMenuNoticeTone("error");
        setMenuNotice("The menu could not be refreshed. The saved menu is unchanged.");
        return;
      }
      writeMenuCache(menu);
      setProducts(toMenuProducts(menu));
      setMenuNoticeTone("ok");
      setMenuNotice("Menu updated.");
    } catch (error) {
      setMenuNoticeTone("error");
      setMenuNotice(message(error));
    } finally {
      menuRefresh.current = false;
      setMenuRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const cached = readMenuCache();
      const savedMenu = cached?.every((item) => Array.isArray(item.packagingUses)) ? cached : null;
      if (cached && !cancelled) setProducts(toMenuProducts(cached));
      let menu = savedMenu;
      if (!menu) {
        try {
          menu = await fetchProducts();
          if (cancelled) return;
          if (!Array.isArray(menu)) throw new Error("The menu response was empty.");
          writeMenuCache(menu);
          setProducts(toMenuProducts(menu));
        } catch (error) {
          if (!cancelled) {
            setMenuNoticeTone("error");
            setMenuNotice(message(error));
          }
          menu = [];
        }
      }
      try {
        const [draft, held, stock] = await Promise.all([
          fetchDraft(),
          fetchHeld(),
          fetchPackaging().catch(() => []),
        ]);
        if (!cancelled) setPackaging(stock);
        if (cancelled) return;
        const rates = new Map((menu || []).map((product) => [product.id, Number(product.parcelCharge) || 0]));
        const stamp = (bill: ApiBill) => ({
          ...bill,
          items: bill.items.map((item) => ({
            ...item,
            note: item.note || "",
            parcelCharge: Number(item.parcelCharge) || rates.get(item.productId) || 0,
          })),
        });
        replaceRegister(stamp(draft || await createDraft()), held.map(stamp));
      } catch (error) {
        if (!cancelled) setLoadError(message(error));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [replaceRegister]);

  const active = useMemo(
    () => register?.bills.find((bill) => bill.id === register.activeId) ?? null,
    [register]
  );
  const totals = useMemo(() => (active ? computeBill(active) : null), [active]);

  const updateBills = useCallback((recipe: (current: PersistedRegister) => PersistedRegister) => {
    const current = registerRef.current;
    if (!current) return;
    const next = recipe(current);
    const open = next.bills.find((bill) => bill.id === next.activeId);
    if (open) summaries.current[open.id] = open.summaryOpen;
    remember(next);
    schedule();
  }, [remember, schedule]);

  const patchActive = useCallback((patch: Partial<BillDraft>) => {
    setNotice(null);
    updateBills((current) => ({
      ...current,
      bills: current.bills.map((bill) => (bill.id === current.activeId ? syncTender({ ...bill, ...patch }) : bill)),
    }));
  }, [updateBills]);

  const addProduct = useCallback((product: Product) => {
    if (product.active === false) return;
    setNotice(null);
    updateBills((current) => ({
      ...current,
      bills: current.bills.map((bill) => {
        if (bill.id !== current.activeId) return bill;
        const existing = bill.items.find((item) => item.id === product.id);
        const items = existing
          ? bill.items.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item))
          : [...bill.items, { ...product, quantity: 1, note: "", parcelCharge: Number(product.parcelCharge) || 0 }];
        return syncTender({ ...bill, items });
      }),
    }));
  }, [updateBills]);

  const removeOne = useCallback((productId: string) => {
    setNotice(null);
    updateBills((current) => ({
      ...current,
      bills: current.bills.map((bill) => {
        if (bill.id !== current.activeId) return bill;
        const items = bill.items
          .map((item) => (item.id === productId ? { ...item, quantity: item.quantity - 1 } : item))
          .filter((item) => item.quantity > 0);
        return syncTender({ ...bill, items });
      }),
    }));
  }, [updateBills]);

  const removeLine = useCallback((productId: string) => {
    setNotice(null);
    updateBills((current) => ({
      ...current,
      bills: current.bills.map((bill) =>
        bill.id === current.activeId ? syncTender({ ...bill, items: bill.items.filter((item) => item.id !== productId) }) : bill
      ),
    }));
  }, [updateBills]);

  const holdBill = useCallback(async () => {
    const current = registerRef.current;
    const open = current?.bills.find((bill) => bill.id === current.activeId);
    if (!open || open.items.length === 0) {
      setNotice("Add items before holding this bill.");
      return false;
    }
    try {
      const saved = await flush();
      if (!saved) return false;
      await holdBillApi(saved.id, saved.version || 1);
      const draft = await createDraft();
      const held = await fetchHeld();
      replaceRegister(draft, held);
      setNotice(null);
      return true;
    } catch (error) {
      setNotice(message(error));
      return false;
    }
  }, [flush, replaceRegister]);

  const openHeld = useCallback(async (targetId: string, mode: "hold" | "clear") => {
    const current = registerRef.current;
    const open = current?.bills.find((bill) => bill.id === current.activeId);
    if (!open || open.id === targetId) return;
    try {
      if (mode === "hold" && open.items.length > 0) {
        const saved = await flush();
        if (saved) await holdBillApi(saved.id, saved.version || 1);
      } else {
        const saved = await flush();
        await cancelBill((saved || open).id, (saved || open).version || 1, "Cleared before opening a held bill");
      }
      await resumeBill(targetId);
      replaceRegister(await fetchDraft(), await fetchHeld());
      setNotice(null);
    } catch (error) {
      setNotice(message(error));
    }
  }, [flush, replaceRegister]);

  const deleteHeld = useCallback(async (id: string) => {
    try {
      await removeHeld(id);
      const draft = await fetchDraft();
      replaceRegister(draft || await createDraft(), await fetchHeld());
      setNotice(null);
    } catch (error) {
      setNotice(message(error));
    }
  }, [replaceRegister]);

  const clearActive = useCallback(() => {
    setNotice(null);
    updateBills((current) => ({
      ...current,
      bills: current.bills.map((bill) => {
        if (bill.id !== current.activeId) return bill;
        return syncTender({
          ...bill,
          items: [],
          discountInput: 0,
          extraCharge: 0,
          discountMode: "amount",
          splitMode: false,
          paymentMethod: "cash",
          payments: { cash: 0, card: 0, upi: 0 },
          amountReceived: 0,
          customerName: "",
          customerPhone: "",
          tableLabel: "",
          orderType: "dine-in",
          printKot: false,
          kitchenNote: "",
        });
      }),
    }));
  }, [updateBills]);

  const charge = useCallback(async () => {
    const current = registerRef.current;
    const open = current?.bills.find((bill) => bill.id === current.activeId);
    const due = open ? computeBill(open) : null;
    if (!open || !due) return false;
    if (charging.current) return false;
    if (open.items.length === 0) {
      setNotice("Add items before placing the order.");
      return false;
    }
    if (open.customerPhone && !/^\d{10}$/.test(open.customerPhone)) {
      setNotice("Enter a 10-digit mobile number, or leave it blank.");
      return false;
    }
    const tendered = amountTendered(open);
    if (tendered + 0.001 < due.payable) {
      setNotice(`Still due ${inr(due.payable - tendered)}. Take the full payment before placing the order.`);
      return false;
    }
    charging.current = true;
    setPlacing(true);
    try {
      const saved = await flush();
      if (!saved) return false;
      closedBillIds.current.add(saved.id);
      editGen.current += 1;
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
      const paid = await completeBill(saved.id, saved.version || 1, draftPayments(saved));
      const sale = billToSale(paid);
      const draft = await createDraft();
      replaceRegister(draft, await fetchHeld());
      void fetchPackaging().then(setPackaging).catch(() => undefined);
      setNotice(null);
      setPrintNotice(null);
      setReceipt(sale);
      return true;
    } catch (error) {
      setNotice(message(error));
      return false;
    } finally {
      charging.current = false;
      setPlacing(false);
    }
  }, [flush, replaceRegister]);

  const updateSale = useCallback((id: string, patch: SalePrintPatch) => {
    void savePrintStatus(id, patch).catch((error: unknown) => setPrintNotice(message(error)));
    setReceipt((current) => (current && current.id === id ? { ...current, ...patch } : current));
  }, []);

  const openPreview = useCallback(() => {
    if (!active || active.items.length === 0) {
      setNotice("Add items before printing a bill.");
      return;
    }
    setPreview(toSale(active, false));
  }, [active]);

  return {
    register,
    products,
    packaging,
    menuRefreshing,
    menuNotice,
    menuNoticeTone,
    refreshMenu,
    loadError,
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
    openPreview,
    printNotice,
    setPrintNotice,
    updateSale,
  };
}
