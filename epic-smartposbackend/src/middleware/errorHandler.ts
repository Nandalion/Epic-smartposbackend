import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError";
import { logger } from "../utils/logger";

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, "This API route does not exist."));
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Check the entered values.",
      errors: error.issues.map((issue) => `${issue.path.join(".") || "request"}: ${issue.message}`),
    });
    return;
  }
  if (error instanceof ApiError) {
    res.status(error.status).json({ success: false, message: error.message, errors: error.errors });
    return;
  }
  logger.error("Unhandled API error", error instanceof Error ? error.message : error);
  res.status(500).json({ success: false, message: "Something went wrong", errors: [] });
}
