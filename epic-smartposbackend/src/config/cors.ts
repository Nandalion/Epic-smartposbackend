import type { CorsOptions } from "cors";
import { env } from "./env";

export const corsOptions: CorsOptions = {
  origin: env.NODE_ENV === "production" ? env.FRONTEND_URL : [env.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
  credentials: false,
  allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key"],
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
};
