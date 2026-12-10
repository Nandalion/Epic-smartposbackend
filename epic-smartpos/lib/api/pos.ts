"use client";

import { api } from "./client";
import type { ApiBill, ApiPackaging, ApiProduct } from "./types";

const MENU_CACHE_KEY = "epic-smartpos-menu-v3";

let menuRequest: Promise<ApiProduct[]> | null = null;

function isMenuItem(value: unknown): value is ApiProduct {
  if (!value || typeof value !== "object") return false;
  const item = value as ApiProduct;
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.price === "number";
}

export function readMenuCache(): ApiProduct[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MENU_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || !parsed.every(isMenuItem)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeMenuCache(menu: ApiProduct[]) {
  if (typeof window === "undefined" || !Array.isArray(menu) || !menu.every(isMenuItem)) return;
  window.localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(menu));
}

export function fetchProducts() {
  if (!menuRequest) {
    menuRequest = api<ApiProduct[]>("/products?limit=100").finally(() => {
      menuRequest = null;
    });
  }
  return menuRequest;
}

export function fetchPackaging() {
  return api<ApiPackaging[]>("/packaging");
}

export function fetchDraft() {
  return api<ApiBill | null>("/bills/draft");
}

export function createDraft() {
  return api<ApiBill>("/bills", { method: "POST" });
}

export function fetchHeld() {
  return api<ApiBill[]>("/bills/held");
}

export function updateBill(id: string, body: unknown) {
  return api<ApiBill>(`/bills/${id}`, { method: "PATCH", body: JSON.stringify(body) });
}

export function holdBill(id: string, version: number) {
  return api<ApiBill>(`/bills/${id}/hold`, { method: "POST", body: JSON.stringify({ version }) });
}

export function resumeBill(id: string) {
  return api<ApiBill>(`/bills/${id}/resume`, { method: "POST" });
}

export function cancelBill(id: string, version: number, reason: string) {
  return api<ApiBill>(`/bills/${id}/cancel`, { method: "POST", body: JSON.stringify({ version, reason }) });
}

export function removeHeld(id: string) {
  return api<{ id: string }>(`/bills/${id}/hold`, { method: "DELETE" });
}

export function completeBill(id: string, version: number, payments: unknown) {
  return api<ApiBill>(`/bills/${id}/complete`, { method: "POST", body: JSON.stringify({ version, payments }) });
}

export function savePrintStatus(id: string, body: unknown) {
  return api<ApiBill>(`/bills/${id}/print-status`, { method: "PATCH", body: JSON.stringify(body) });
}

export function fetchPaidBills(from?: string, to?: string) {
  const params = new URLSearchParams({ status: "PAID" });
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return api<ApiBill[]>(`/bills?${params.toString()}`);
}

export function findCustomer(mobile: string) {
  return api<{ name?: string; mobile: string }[]>(`/customers?mobile=${mobile}`);
}
