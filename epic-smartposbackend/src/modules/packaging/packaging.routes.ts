import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./packaging.controller";
import { idParam, packagingAdd, packagingCreate, packagingPatch } from "./packaging.schema";

const router = Router();
router.use(authenticate);
router.get("/", authorize("admin", "cashier"), asyncHandler(controller.list));
router.post("/", authorize("admin"), validate({ body: packagingCreate }), asyncHandler(controller.create));
router.post("/:id/add", authorize("admin"), validate({ params: idParam, body: packagingAdd }), asyncHandler(controller.add));
router.patch("/:id", authorize("admin"), validate({ params: idParam, body: packagingPatch }), asyncHandler(controller.update));

export default router;
