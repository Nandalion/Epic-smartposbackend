import { z } from "zod";

const item = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(999),
  note: z.string().trim().max(80).optional(),
});

const payment = z.object({
  method: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().nonnegative().max(1_000_000),
  reference: z.string().trim().max(80).optional(),
});

export const billBodySchema = z.object({
  version: z.number().int().positive(),
  orderType: z.enum(["DINE_IN", "TAKEAWAY"]),
  items: z.array(item).max(100),
  customer: z
    .object({
      name: z.string().trim().max(80).optional(),
      mobile: z.string().trim().max(15).optional(),
    })
    .nullable()
    .optional(),
  discountMode: z.enum(["amount", "percent"]).default("amount"),
  discountInput: z.number().nonnegative().max(1_000_000).default(0),
  extraCharge: z.number().nonnegative().max(1_000_000).default(0),
  payments: z.array(payment).max(6).default([]),
  kitchenNote: z.string().trim().max(240).default(""),
  printKot: z.boolean().default(false),
  tableLabel: z.string().trim().max(40).default(""),
});

export const versionSchema = z.object({ version: z.number().int().positive() });

export const completeSchema = z.object({
  version: z.number().int().positive(),
  payments: z.array(payment).min(1).max(6),
});

export const cancelSchema = z.object({
  version: z.number().int().positive(),
  reason: z.string().trim().min(3).max(160),
});

export const printSchema = z.object({
  billPrintStatus: z.enum(["printed", "dialog", "failed"]).optional(),
  kotPrintStatus: z.enum(["printed", "dialog", "failed"]).optional(),
});

export const idParam = z.object({ id: z.string().min(1) });

export const listQuery = z.object({
  status: z.enum(["DRAFT", "HELD", "PENDING_PAYMENT", "PAID", "CANCELLED"]).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mine: z.enum(["true", "false"]).optional(),
});
