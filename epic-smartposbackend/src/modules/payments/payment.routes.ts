import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./payment.controller";

const router = Router();
router.get("/", authenticate, authorize("admin", "cashier"), asyncHandler(controller.list));

export default router;
