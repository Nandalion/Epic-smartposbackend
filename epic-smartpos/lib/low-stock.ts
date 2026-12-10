import type { Product } from "@/lib/catalog";
import type { ApiPackaging } from "@/lib/api/types";

const UNIT_FACTORS: Record<string, { family: "count" | "mass" | "volume"; factor: number }> = {
  pcs: { family: "count", factor: 1 },
  pc: { family: "count", factor: 1 },
  g: { family: "mass", factor: 1 },
  gm: { family: "mass", factor: 1 },
  kg: { family: "mass", factor: 1000 },
  ml: { family: "volume", factor: 1 },
  l: { family: "volume", factor: 1000 },
  litre: { family: "volume", factor: 1000 },
  liter: { family: "volume", factor: 1000 },
};

function toBase(amount: number, fromUnit: string, baseUnit: string) {
  const from = UNIT_FACTORS[fromUnit.trim().toLowerCase()];
  const base = UNIT_FACTORS[baseUnit.trim().toLowerCase()];
  if (!from || !base || (from.family !== base.family && (from.family === "count" || base.family === "count"))) return null;
  return Math.round((amount * from.factor) / base.factor * 1000) / 1000;
}

export function lowStockAlert(
  products: Product[],
  stock: ApiPackaging[],
  items: { id: string; quantity: number }[],
) {
  const catalog = new Map(products.map((product) => [product.id, product]));
  const levels = new Map(stock.map((item) => [item.id, item]));
  const needed = new Map<string, number>();
  const lines: string[] = [];

  for (const item of items) {
    const uses = catalog.get(item.id)?.packagingUses || [];
    for (const use of uses) {
      const level = levels.get(use.inventoryId);
      if (!level || item.quantity <= 0) continue;
      const base = level.baseUnit || level.unit || "pcs";
      const amount = toBase(use.quantity * item.quantity, use.unit || "pcs", base);
      if (amount === null) {
        lines.push(`${level.name} is counted in ${base}, but this product uses ${use.unit || "pcs"}`);
        continue;
      }
      needed.set(use.inventoryId, (needed.get(use.inventoryId) || 0) + amount);
    }
  }

  for (const [id, required] of needed) {
    const level = levels.get(id);
    if (!level) continue;
    const available = Number(level.availableQty) || 0;
    const lowAt = Number(level.lowStockAt) || 0;
    const shown = Number(level.lowStockBills) || 0;
    if (available <= 0 || available + 0.0001 < required) {
      lines.push(`${level.name} is out of stock`);
    } else if (available <= lowAt && shown < 3) {
      lines.push(`${level.name} stock is low`);
    }
  }

  if (!lines.length) return null;
  return `Low stock: ${lines.join(", ")}. You can still place the order.`;
}
