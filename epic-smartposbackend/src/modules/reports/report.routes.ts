import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./report.controller";

const router = Router();
router.use(authenticate, authorize("admin"));
router.get("/dashboard", asyncHandler(controller.dashboard));
router.get("/sales", asyncHandler(controller.sales));
router.get("/daily", asyncHandler(controller.daily));
router.get("/monthly", asyncHandler(controller.monthly));
router.get("/payment-methods", asyncHandler(controller.paymentMethods));
router.get("/top-products", asyncHandler(controller.topProducts));

export default router;
