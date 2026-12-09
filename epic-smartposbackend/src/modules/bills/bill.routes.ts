import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import * as controller from "./bill.controller";
import { billBodySchema, cancelSchema, completeSchema, idParam, listQuery, printSchema, versionSchema } from "./bill.schema";

const router = Router();
router.use(authenticate, authorize("admin", "cashier"));

router.post("/", asyncHandler(controller.create));
router.get("/", validate({ query: listQuery }), asyncHandler(controller.list));
router.get("/held", asyncHandler(controller.held));
router.get("/draft", asyncHandler(controller.draft));
router.get("/:id", validate({ params: idParam }), asyncHandler(controller.getOne));
router.patch("/:id", validate({ params: idParam, body: billBodySchema }), asyncHandler(controller.update));
router.post("/hold", (_req, res) => {
  res.status(400).json({ success: false, message: "Open a bill before holding it.", errors: [] });
});
router.post("/:id/hold", validate({ params: idParam, body: versionSchema }), asyncHandler(controller.hold));
router.post("/:id/resume", validate({ params: idParam }), asyncHandler(controller.resume));
router.delete("/:id/hold", validate({ params: idParam }), asyncHandler(controller.removeHold));
router.post("/:id/complete", validate({ params: idParam, body: completeSchema }), asyncHandler(controller.complete));
router.post("/:id/cancel", validate({ params: idParam, body: cancelSchema }), asyncHandler(controller.cancel));
router.get("/:id/receipt", validate({ params: idParam }), asyncHandler(controller.receipt));
router.patch("/:id/print-status", validate({ params: idParam, body: printSchema }), asyncHandler(controller.printStatus));

export default router;
