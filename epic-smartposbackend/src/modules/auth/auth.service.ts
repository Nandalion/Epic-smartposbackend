import { env } from "../../config/env";
import { db } from "../../config/firebase";
import { ApiError } from "../../utils/ApiError";

async function resolveEmail(identifier: string) {
  const snap = await db().collection("users").where("username", "==", identifier).limit(1).get();
  const email = snap.docs[0]?.data()?.email;
  return typeof email === "string" && email ? email : identifier;
}

export async function signIn(identifier: string, password: string) {
  const email = await resolveEmail(identifier);
  const emulator = env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST || "";
  const apiKey = env.FIREBASE_API_KEY || (emulator ? "demo-key" : "");
  if (!apiKey) throw new ApiError(503, "Set FIREBASE_API_KEY on the API server so staff can sign in.");

  const url = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`
    : `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
  } catch {
    throw new ApiError(503, "The sign-in service is unreachable.");
  }

  const body = (await response.json().catch(() => null)) as { idToken?: string; expiresIn?: string; email?: string } | null;
  if (!response.ok || !body?.idToken) throw new ApiError(401, "Username or password is incorrect.");
  return { idToken: body.idToken, expiresIn: Number(body.expiresIn) || 3600, email: body.email || email };
}
