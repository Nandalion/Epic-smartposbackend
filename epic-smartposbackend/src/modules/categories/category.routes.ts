import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./category.controller";
import { categoryBody, categoryPatch, idParam } from "./category.schema";

const router = Router();
router.use(authenticate);
router.get("/", authorize("admin", "cashier"), asyncHandler(controller.list));
router.post("/", authorize("admin"), validate({ body: categoryBody }), asyncHandler(controller.create));
router.patch("/:id", authorize("admin"), validate({ params: idParam, body: categoryPatch }), asyncHandler(controller.update));
router.delete("/:id", authorize("admin"), validate({ params: idParam }), asyncHandler(controller.remove));

export default router;
