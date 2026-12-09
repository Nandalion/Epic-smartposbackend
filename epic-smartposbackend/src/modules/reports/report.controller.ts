import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as reports from "./report.service";

export async function dashboard(_req: Request, res: Response) {
  sendData(res, 200, "Dashboard fetched", await reports.dashboard());
}

export async function sales(req: Request, res: Response) {
  sendData(res, 200, "Sales fetched", await reports.sales(req.query.from as string | undefined, req.query.to as string | undefined));
}

export async function daily(req: Request, res: Response) {
  sendData(res, 200, "Daily sales fetched", await reports.daily(req.query.date as string | undefined));
}

export async function monthly(req: Request, res: Response) {
  sendData(res, 200, "Monthly sales fetched", await reports.monthly(req.query.month as string | undefined));
}

export async function paymentMethods(req: Request, res: Response) {
  sendData(res, 200, "Payment totals fetched", await reports.paymentMethods(req.query.from as string | undefined, req.query.to as string | undefined));
}

export async function topProducts(req: Request, res: Response) {
  sendData(res, 200, "Top products fetched", await reports.topProducts(req.query.from as string | undefined, req.query.to as string | undefined));
}
