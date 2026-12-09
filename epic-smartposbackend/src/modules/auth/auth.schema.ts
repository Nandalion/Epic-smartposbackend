import { z } from "zod";

export const loginBody = z.object({
  email: z.string().trim().min(1).max(120),
  password: z.string().min(6).max(128),
});
