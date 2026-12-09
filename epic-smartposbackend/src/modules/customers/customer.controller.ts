import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as customers from "./customer.service";

export async function list(req: Request, res: Response) {
  sendData(res, 200, "Customers fetched", await customers.listCustomers(req.query as never));
}

export async function getOne(req: Request, res: Response) {
  sendData(res, 200, "Customer fetched", await customers.getCustomer(req.params.id));
}

export async function create(req: Request, res: Response) {
  sendData(res, 201, "Customer saved", await customers.saveCustomer(req.body));
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Customer updated", await customers.updateCustomer(req.params.id, req.body));
}
