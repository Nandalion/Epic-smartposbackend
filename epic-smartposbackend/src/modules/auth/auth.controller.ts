import type { Request, Response } from "express";
import { sendData } from "../../utils/response";
import { signIn } from "./auth.service";

export async function login(req: Request, res: Response) {
  sendData(res, 200, "Signed in", await signIn(req.body.email, req.body.password));
}

export async function me(req: Request, res: Response) {
  sendData(res, 200, "Session verified", req.user);
}
