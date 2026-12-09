import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { loginLimiter } from "../../middleware/rateLimiter";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import * as controller from "./auth.controller";
import { loginBody } from "./auth.schema";

const router = Router();
router.post("/login", loginLimiter, validate({ body: loginBody }), asyncHandler(controller.login));
router.get("/me", authenticate, asyncHandler(controller.me));

export default router;
