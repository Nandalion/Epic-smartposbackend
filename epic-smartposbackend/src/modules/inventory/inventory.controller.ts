import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as inventory from "./inventory.service";

export async function list(_req: Request, res: Response) {
  sendData(res, 200, "Inventory fetched", await inventory.listInventory());
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Inventory updated", await inventory.updateInventory(req.params.productId, req.body));
}
