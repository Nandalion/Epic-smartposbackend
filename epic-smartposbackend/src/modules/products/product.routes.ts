import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./product.controller";
import { idParam, productBody, productPatch, productQuery } from "./product.schema";

const router = Router();
router.use(authenticate);
router.get("/", authorize("admin", "cashier"), validate({ query: productQuery }), asyncHandler(controller.list));
router.get("/:id", authorize("admin", "cashier"), validate({ params: idParam }), asyncHandler(controller.getOne));
router.post("/", authorize("admin"), validate({ body: productBody }), asyncHandler(controller.create));
router.patch("/:id", authorize("admin"), validate({ params: idParam, body: productPatch }), asyncHandler(controller.update));
router.delete("/:id", authorize("admin"), validate({ params: idParam }), asyncHandler(controller.remove));

export default router;
