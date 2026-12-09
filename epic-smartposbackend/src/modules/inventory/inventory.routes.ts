import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./inventory.controller";
import { idParam, inventoryPatch } from "./inventory.schema";

const router = Router();
router.use(authenticate, authorize("admin"));
router.get("/", asyncHandler(controller.list));
router.patch("/:productId", validate({ params: idParam, body: inventoryPatch }), asyncHandler(controller.update));

export default router;
