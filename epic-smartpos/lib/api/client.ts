"use client";

import { clientAuth } from "@/lib/firebase";

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "https://epic-smartposbackend.vercel.app/api/v1";

export class ApiRequestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const authDisabled = process.env.NEXT_PUBLIC_AUTH_DISABLED === "true";

async function token(force = false) {
  if (authDisabled) return "";
  const user = clientAuth().currentUser;
  if (!user) throw new ApiRequestError(401, "Sign in again.");
  return user.getIdToken(force);
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const accessToken = await token(false);
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init.headers || {}),
    },
  });
  if (response.status === 401 && retry) {
    await token(true);
    return api<T>(path, init, false);
  }
  const body = (await response.json().catch(() => null)) as { success?: boolean; message?: string; data?: T } | null;
  if (!response.ok || body?.success === false) {
    throw new ApiRequestError(response.status, body?.message || "The request failed.");
  }
  return body?.data as T;
}
