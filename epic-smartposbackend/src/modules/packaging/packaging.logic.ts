export type StockUse = { inventoryId: string; quantity: number; unit: string };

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

export function roundStock(value: number) {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function formatQty(value: number) {
  const rounded = roundStock(value);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function convertToBase(amount: number, fromUnit: string, baseUnit: string) {
  const from = UNIT_FACTORS[fromUnit.trim().toLowerCase()];
  const base = UNIT_FACTORS[baseUnit.trim().toLowerCase()];
  if (!from || !base) throw new Error(`Use pcs, g, kg, ml, or litre.`);
  if (from.family === "count" || base.family === "count") {
    if (from.family !== base.family) throw new Error(`Pieces cannot be mixed with ${fromUnit || baseUnit}.`);
    return roundStock(amount * from.factor / base.factor);
  }
  return roundStock(amount * from.factor / base.factor);
}

export function usageDemand(lines: { quantity: number; packagingUses?: StockUse[] }[]) {
  const demand = new Map<string, { quantity: number; unit: string }[]>();
  for (const line of lines) {
    if (line.quantity <= 0) continue;
    for (const use of line.packagingUses || []) {
      if (!use.inventoryId || use.quantity <= 0) continue;
      const parts = demand.get(use.inventoryId) || [];
      parts.push({ quantity: use.quantity * line.quantity, unit: use.unit || "pcs" });
      demand.set(use.inventoryId, parts);
    }
  }
  return demand;
}

export function requiredBase(parts: { quantity: number; unit: string }[], baseUnit: string) {
  return roundStock(parts.reduce((sum, part) => sum + convertToBase(part.quantity, part.unit, baseUnit), 0));
}

export function packagingShortage(name: string, unit: string, available: number, required: number) {
  const label = unit || "pcs";
  return `Insufficient stock: ${name}. Available: ${formatQty(available)} ${label}. Required: ${formatQty(required)} ${label}.`;
}
