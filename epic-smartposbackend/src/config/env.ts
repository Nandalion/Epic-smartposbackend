import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const blankToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const schema = z.object({
  PORT: z.preprocess(blankToUndefined, z.coerce.number().default(5000)),
  NODE_ENV: z.preprocess(blankToUndefined, z.enum(["development", "test", "production"]).default("development")),
  FRONTEND_URL: z.preprocess(blankToUndefined, z.string().default("http://localhost:3000")),
  AUTH_DISABLED: z.preprocess(blankToUndefined, z.enum(["true", "false"]).default("false")),
  FIREBASE_PROJECT_ID: z.string().default(""),
  FIREBASE_CLIENT_EMAIL: z.string().default(""),
  FIREBASE_PRIVATE_KEY: z.string().default(""),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().default(""),
  FIREBASE_API_KEY: z.string().default(""),
  FIREBASE_AUTH_EMULATOR_HOST: z.string().default(""),
});

const parsed = schema.parse(process.env);

function fromServiceAccount() {
  if (!parsed.FIREBASE_SERVICE_ACCOUNT_PATH) return { projectId: "", clientEmail: "", privateKey: "" };
  const filePath = path.resolve(parsed.FIREBASE_SERVICE_ACCOUNT_PATH);
  if (!fs.existsSync(filePath)) return { projectId: "", clientEmail: "", privateKey: "" };
  const json = JSON.parse(fs.readFileSync(filePath, "utf8")) as {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  return {
    projectId: json.project_id || "",
    clientEmail: json.client_email || "",
    privateKey: json.private_key || "",
  };
}

const file = fromServiceAccount();

export const env = {
  ...parsed,
  authDisabled: parsed.AUTH_DISABLED === "true" && parsed.NODE_ENV !== "production",
  FIREBASE_PROJECT_ID: parsed.FIREBASE_PROJECT_ID || file.projectId,
  FIREBASE_CLIENT_EMAIL: parsed.FIREBASE_CLIENT_EMAIL || file.clientEmail,
  FIREBASE_PRIVATE_KEY: (parsed.FIREBASE_PRIVATE_KEY || file.privateKey).replace(/\\n/g, "\n"),
};

export function firebaseConfigured() {
  return Boolean(env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY);
}
