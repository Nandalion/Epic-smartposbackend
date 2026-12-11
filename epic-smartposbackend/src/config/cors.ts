import type { CorsOptions } from "cors";
import { env } from "./env";

const allowed = new Set([
  env.FRONTEND_URL,
  "https://epic-smartpos.vercel.app",
  ...(env.NODE_ENV === "production" ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"]),
]);

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    callback(null, !origin || allowed.has(origin));
  },
  credentials: false,
  allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key"],
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
};
