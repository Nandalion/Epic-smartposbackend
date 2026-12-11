import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { corsOptions } from "./config/cors";
import { env, firebaseConfigured } from "./config/env";
import { openApi } from "./docs/openapi";
import { apiLimiter } from "./middleware/rateLimiter";
import { errorHandler, notFound } from "./middleware/errorHandler";
import authRoutes from "./modules/auth/auth.routes";
import productRoutes from "./modules/products/product.routes";
import categoryRoutes from "./modules/categories/category.routes";
import billRoutes from "./modules/bills/bill.routes";
import customerRoutes from "./modules/customers/customer.routes";
import paymentRoutes from "./modules/payments/payment.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import packagingRoutes from "./modules/packaging/packaging.routes";
import reportRoutes from "./modules/reports/report.routes";
import orderRoutes from "./modules/orders/order.routes";

function health(_req: express.Request, res: express.Response) {
  res.json({
    success: true,
    message: "EPIC Snacks API is running",
    data: { firebase: firebaseConfigured() ? "configured" : "missing" },
  });
}

export function createApp() {
  const app = express();
  const production = env.NODE_ENV === "production";
  const adminDir = path.join(process.cwd(), "public", "admin");
  app.disable("x-powered-by");
  app.use(helmet({
    contentSecurityPolicy: production ? undefined : false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    hsts: production,
  }));
  app.use(cors(corsOptions));
  app.use(express.json({ limit: "1mb" }));
  app.get("/health", health);
  app.get("/api/v1/health", health);
  app.use("/admin", express.static(adminDir, { index: false, redirect: false }));
  app.get(/^\/admin\/?$/, (_req, res) => {
    res.sendFile(path.join(adminDir, "index.html"));
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApi));
  app.use("/api/v1", apiLimiter);
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/products", productRoutes);
  app.use("/api/v1/categories", categoryRoutes);
  app.use("/api/v1/bills", billRoutes);
  app.use("/api/v1/customers", customerRoutes);
  app.use("/api/v1/payments", paymentRoutes);
  app.use("/api/v1/inventory", inventoryRoutes);
  app.use("/api/v1/packaging", packagingRoutes);
  app.use("/api/v1/reports", reportRoutes);
  app.use("/api/v1/orders", orderRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

export default createApp();
