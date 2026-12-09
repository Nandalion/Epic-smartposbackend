import { z } from "zod";

const rupees = z.number().nonnegative().max(100000);

export const productBody = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  price: rupees,
  image: z.string().max(700_000).optional(),
  categoryId: z.string().trim().min(1),
  isAvailable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  parcelCharge: rupees.optional(),
  taxRate: z.number().nonnegative().max(100).optional(),
  charges: rupees.optional(),
  discount: rupees.optional(),
  packagingId: z.string().trim().max(80).optional(),
  packagingQty: z.number().nonnegative().max(100000).optional(),
  packagingUses: z.array(z.object({
    inventoryId: z.string().trim().min(1).max(80),
    quantity: z.number().positive().max(100000),
    unit: z.enum(["pcs", "g", "kg", "ml", "l"]),
  })).max(8).optional(),
});

export const productPatch = productBody.partial();
export const productQuery = z.object({
  categoryId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(100),
  includeInactive: z.enum(["true", "false"]).optional(),
});
export const idParam = z.object({ id: z.string().min(1) });
