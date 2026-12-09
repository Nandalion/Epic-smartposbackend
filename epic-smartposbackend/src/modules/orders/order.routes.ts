import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { db } from "../../config/firebase";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendData } from "../../utils/response";
import { serialize } from "../../utils/serialize";

const router = Router();
router.use(authenticate, authorize("admin", "cashier"));

router.get("/", asyncHandler(async (req, res) => {
  const snap = await db().collection("orders").limit(200).get();
  const rows = serialize(
    snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, any>)
      .filter((order) => req.user!.role === "admin" || order.createdBy === req.user!.uid)
  );
  sendData(res, 200, "Orders fetched", rows);
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const snap = await db().collection("orders").doc(req.params.id).get();
  if (!snap.exists) throw new ApiError(404, "Order not found.");
  if (req.user!.role !== "admin" && snap.data()?.createdBy !== req.user!.uid) throw new ApiError(403, "You cannot open this order.");
  sendData(res, 200, "Order fetched", serialize({ id: snap.id, ...snap.data() }));
}));

export default router;
