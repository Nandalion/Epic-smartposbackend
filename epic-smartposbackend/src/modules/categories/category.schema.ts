import { z } from "zod";

export const categoryBody = z.object({
  name: z.string().trim().min(1).max(80),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export const categoryPatch = categoryBody.partial();
export const idParam = z.object({ id: z.string().min(1) });
