import { z } from "zod";

export const idParam = z.object({ id: z.string().min(1) });
export const packagingCreate = z.object({
  name: z.string().trim().min(1).max(80),
  baseUnit: z.enum(["pcs", "g", "ml"]),
  packSize: z.number().positive().max(1_000_000),
  packLabel: z.string().trim().max(40).optional(),
});
export const packagingAdd = z.object({
  quantity: z.number().positive().max(1_000_000),
  by: z.enum(["pack", "unit"]).optional(),
});
export const packagingPatch = z.object({
  availableQty: z.number().nonnegative().max(1_000_000),
});
