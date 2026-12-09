import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as packaging from "./packaging.service";

export async function list(_req: Request, res: Response) {
  sendData(res, 200, "Inventory fetched", await packaging.listPackaging());
}

export async function create(req: Request, res: Response) {
  sendData(res, 201, "Inventory item added", await packaging.createPackaging(req.body));
}

export async function add(req: Request, res: Response) {
  sendData(res, 200, "Stock added", await packaging.addPackagingStock(req.params.id, req.body.quantity, req.body.by || "unit"));
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Stock updated", await packaging.setPackagingStock(req.params.id, req.body.availableQty));
}
