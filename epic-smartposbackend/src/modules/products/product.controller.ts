import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as products from "./product.service";

export async function list(req: Request, res: Response) {
  const result = await products.listProducts(req.user!.role, req.query as never);
  sendData(res, 200, "Products fetched successfully", result.rows, { page: result.page, limit: result.limit, total: result.total });
}

export async function getOne(req: Request, res: Response) {
  sendData(res, 200, "Product fetched", await products.getProduct(req.params.id, req.user!.role));
}

export async function create(req: Request, res: Response) {
  sendData(res, 201, "Product created", await products.createProduct(req.body));
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Product updated", await products.updateProduct(req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  sendData(res, 200, "Product deleted", await products.deleteProduct(req.params.id));
}
