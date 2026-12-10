"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { inr } from "@/lib/money";
import SearchBar from "../Utils/SearchBar";

interface ProductsModuleProps {
  products: Product[];
  categoryId: string;
  cart: { id: string; quantity: number }[];
  refreshing: boolean;
  notice: string | null;
  noticeTone: "ok" | "error";
  onRefresh: () => void;
  onAdd: (product: Product) => void;
  onRemove: (productId: string) => void;
}

function ProductsModule({ products, categoryId, cart, refreshing, notice, noticeTone, onRefresh, onAdd, onRemove }: ProductsModuleProps) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const visible = useMemo(() => {
    if (query) {
      return products.filter((product) => product.name.toLowerCase().includes(query));
    }
    return products.filter((product) => product.categoryId === categoryId);
  }, [products, categoryId, query]);

  const getQuantity = (id: string) => cart.find((item) => item.id === id)?.quantity ?? 0;

  return (
    <section className="flex h-full min-h-[24rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white lg:min-h-0">
      <div className="shrink-0 border-b border-neutral-100 p-3">
        <SearchBar search={search} onSearch={setSearch} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs text-neutral-500">
            {query
              ? `${visible.length} match${visible.length === 1 ? "" : "es"} across the menu`
              : `${visible.length} item${visible.length === 1 ? "" : "s"} in this category`}
            {" · F3 to search"}
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh menu"
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-70"
          >
            {refreshing ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-[#DC2626]" />
            ) : (
              <RefreshCw size={13} />
            )}
            Refresh
          </button>
        </div>
        {notice && (
          <p className={`mt-2 text-xs font-medium ${noticeTone === "error" ? "text-[#DC2626]" : "text-emerald-700"}`}>
            {notice}
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-neutral-500">
            {query ? `Nothing matches “${search.trim()}”.` : "No items in this category yet."}
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-2">
            {visible.map((product) => {
              const quantity = getQuantity(product.id);
              const selected = quantity > 0;
              const off = product.active === false;

              return (
                <li
                  key={product.id}
                  onClick={() => {
                    if (!off) onAdd(product);
                  }}
                  aria-disabled={off}
                  className={`flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition ${
                    off
                      ? "cursor-not-allowed border-neutral-200 opacity-90 blur-[1px]"
                      : `cursor-pointer hover:shadow-md active:scale-[0.99] ${selected ? "border-red-600" : "border-neutral-200"}`
                  }`}
                >
                    <div className="aspect-square bg-neutral-100 p-1.5">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full rounded-md object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-2">
                      <h3 className="line-clamp-2 text-xs font-semibold leading-tight text-neutral-950">
                        {product.name}
                      </h3>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-bold text-red-600">{inr(product.price, 0)}</span>
                        {off ? (
                          <span className="text-xs font-semibold text-neutral-400">Unavailable</span>
                        ) : selected ? (
                          <div
                            className="flex items-center gap-1"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={`Remove one ${product.name}`}
                              onClick={() => onRemove(product.id)}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-200 text-xs font-bold"
                            >
                              −
                            </button>
                            <span className="min-w-3 text-center text-xs font-bold">{quantity}</span>
                            <button
                              type="button"
                              aria-label={`Add one ${product.name}`}
                              onClick={() => onAdd(product)}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-neutral-400">Add</span>
                        )}
                      </div>
                    </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default ProductsModule;
