import { z } from "zod";

const mobile = z.string().trim().regex(/^\d{10}$/, "Enter a 10-digit mobile number");

export const customerBody = z.object({
  name: z.string().trim().min(1).max(80),
  mobile,
});
export const customerPatch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  mobile: mobile.optional(),
});
export const customerQuery = z.object({
  mobile: z.string().trim().optional(),
  search: z.string().trim().optional(),
});
export const idParam = z.object({ id: z.string().min(1) });
