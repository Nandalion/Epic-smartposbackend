import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./customer.controller";
import { customerBody, customerPatch, customerQuery, idParam } from "./customer.schema";

const router = Router();
router.use(authenticate, authorize("admin", "cashier"));
router.get("/", validate({ query: customerQuery }), asyncHandler(controller.list));
router.get("/:id", validate({ params: idParam }), asyncHandler(controller.getOne));
router.post("/", validate({ body: customerBody }), asyncHandler(controller.create));
router.patch("/:id", validate({ params: idParam, body: customerPatch }), asyncHandler(controller.update));

export default router;
