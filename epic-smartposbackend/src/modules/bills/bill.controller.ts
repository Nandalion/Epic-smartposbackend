import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import { listPackaging } from "../packaging/packaging.service";
import * as bills from "./bill.service";

export async function create(req: Request, res: Response) {
  const bill = await bills.createDraft(req.user!.uid, req.user!.name);
  sendData(res, 201, "Bill started", bill);
}

export async function list(req: Request, res: Response) {
  const data = await bills.listBills(req.user!.uid, req.user!.role, req.query as never);
  sendData(res, 200, "Bills fetched", data, { page: 1, limit: data.length, total: data.length });
}

export async function held(_req: Request, res: Response) {
  const data = await bills.listHeld();
  sendData(res, 200, "Held bills fetched", data);
}

export async function draft(req: Request, res: Response) {
  sendData(res, 200, "Open bill fetched", await bills.myDraft(req.user!.uid));
}

export async function getOne(req: Request, res: Response) {
  sendData(res, 200, "Bill fetched", await bills.getBill(req.params.id, req.user!.uid, req.user!.role));
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Bill updated", await bills.updateBill(req.params.id, req.user!.uid, req.user!.role, req.body));
}

export async function hold(req: Request, res: Response) {
  sendData(res, 200, "Bill held", await bills.holdBill(req.params.id, req.user!.uid, req.user!.role, req.body.version));
}

export async function resume(req: Request, res: Response) {
  sendData(res, 200, "Bill restored", await bills.resumeBill(req.params.id, req.user!.uid, req.user!.role));
}

export async function removeHold(req: Request, res: Response) {
  await bills.releaseHold(req.params.id, req.user!.uid, req.user!.role);
  sendData(res, 200, "Held bill removed", { id: req.params.id });
}

export async function complete(req: Request, res: Response) {
  const bill = await bills.completeBill(req.params.id, req.user!.uid, req.user!.role, req.user!.name, req.body.version, req.body.payments);
  sendData(res, 200, "Bill completed", bill, { inventory: await listPackaging() });
}

export async function cancel(req: Request, res: Response) {
  sendData(res, 200, "Bill cancelled", await bills.cancelBill(req.params.id, req.user!.uid, req.user!.role, req.body.version, req.body.reason));
}

export async function receipt(req: Request, res: Response) {
  sendData(res, 200, "Receipt fetched", await bills.getBill(req.params.id, req.user!.uid, req.user!.role));
}

export async function printStatus(req: Request, res: Response) {
  sendData(res, 200, "Print status saved", await bills.markPrint(req.params.id, req.user!.uid, req.user!.role, req.body));
}
