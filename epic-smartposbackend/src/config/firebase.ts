import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { ApiError } from "../utils/ApiError";
import { env, firebaseConfigured } from "./env";

export function assertFirebase() {
  if (!firebaseConfigured()) {
    throw new ApiError(503, "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY on the API server.");
  }
  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    });
  }
}

export function db() {
  assertFirebase();
  return getFirestore();
}

export function auth() {
  assertFirebase();
  return getAuth();
}
