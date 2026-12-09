import type { NextFunction, Request, Response } from "express";
import { auth, db } from "../config/firebase";
import { env } from "../config/env";
import type { StaffRole } from "../types/express";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";

function isRole(value: unknown): value is StaffRole {
  return value === "admin" || value === "cashier";
}

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token && env.authDisabled) {
    req.user = { uid: "local-cashier", email: "cashier@local", role: "cashier", name: "Cashier" };
    next();
    return;
  }
  if (!token) throw new ApiError(401, "Sign in again. The request has no Firebase token.");

  let decoded;
  try {
    decoded = await auth().verifyIdToken(token);
  } catch {
    throw new ApiError(401, "The sign-in session expired. Sign in again.");
  }

  if (!isRole(decoded.role)) {
    throw new ApiError(403, "This account has no POS role. Ask an admin to assign cashier or admin access.");
  }

  const profile = await db().collection("users").doc(decoded.uid).get();
  const data = profile.data();
  if (!profile.exists || data?.disabled === true || data?.role !== decoded.role) {
    throw new ApiError(403, "This staff account is inactive or does not match the assigned role.");
  }

  req.user = {
    uid: decoded.uid,
    email: decoded.email,
    role: decoded.role,
    name: typeof data?.name === "string" && data.name.trim() ? data.name.trim() : "Cashier",
  };
  next();
});
