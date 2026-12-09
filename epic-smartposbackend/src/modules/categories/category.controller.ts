import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import * as categories from "./category.service";

export async function list(req: Request, res: Response) {
  sendData(res, 200, "Categories fetched", await categories.listCategories(req.user!.role));
}

export async function create(req: Request, res: Response) {
  sendData(res, 201, "Category created", await categories.createCategory(req.body));
}

export async function update(req: Request, res: Response) {
  sendData(res, 200, "Category updated", await categories.updateCategory(req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  sendData(res, 200, "Category deleted", await categories.deleteCategory(req.params.id));
}
