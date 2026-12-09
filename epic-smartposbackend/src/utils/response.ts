import type { Response } from "express";

export function sendData(res: Response, status: number, message: string, data: unknown, meta?: Record<string, unknown>) {
  res.status(status).json({ success: true, message, data, ...(meta ? { meta } : {}) });
}
