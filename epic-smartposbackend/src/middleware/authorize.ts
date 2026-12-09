import type { NextFunction, Request, Response } from "express";
import type { StaffRole } from "../types/express";
import { ApiError } from "../utils/ApiError";

export function authorize(...roles: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new ApiError(403, "You do not have access to this action."));
      return;
    }
    next();
  };
}
