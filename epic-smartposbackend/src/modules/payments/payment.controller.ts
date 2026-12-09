import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as payments from "./payment.service";

export async function list(req: Request, res: Response) {
  sendData(res, 200, "Payments fetched", await payments.listPayments(req.user!.uid, req.user!.role));
}
