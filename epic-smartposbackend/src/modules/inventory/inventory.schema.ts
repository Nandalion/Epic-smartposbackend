import { z } from "zod";

export const inventoryPatch = z.object({
  trackStock: z.boolean(),
  onHand: z.number().int().nonnegative().max(100000),
});
export const idParam = z.object({ productId: z.string().min(1) });
