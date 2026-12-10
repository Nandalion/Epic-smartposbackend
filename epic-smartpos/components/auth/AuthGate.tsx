"use client";

import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, type User } from "firebase/auth";
import { clientAuth, firebaseConfigured } from "@/lib/firebase";

export default function AuthGate({ children }: { children: ReactNode }) {
  if (process.env.NEXT_PUBLIC_AUTH_DISABLED === "true") return children;
  return <AuthScreen>{children}</AuthScreen>;
}

function AuthScreen({ children }: { children: ReactNode }) {
  const configured = firebaseConfigured();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!configured) {
      setReady(true);
      return;
    }
    return onAuthStateChanged(clientAuth(), (next) => {
      setUser(next);
      setReady(true);
    });
  }, [configured]);

  if (!ready) {
    return <div className="flex h-dvh items-center justify-center bg-neutral-100 text-sm text-neutral-500">Opening register…</div>;
  }

  if (!configured) {
    return (
      <div className="flex h-dvh items-center justify-center bg-neutral-100 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-neutral-950">Connect EPIC SmartPOS</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600">
            Add the public Firebase web config and `NEXT_PUBLIC_API_BASE_URL` to the frontend environment. The Admin private key stays on the API server.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-dvh items-center justify-center bg-neutral-100 px-4">
        <form
          className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm"
          onSubmit={(event) => {
            event.preventDefault();
            setBusy(true);
            setError(null);
            void signInWithEmailAndPassword(clientAuth(), email.trim(), password)
              .catch(() => setError("Email or password is incorrect, or this staff account is not set up."))
              .finally(() => setBusy(false));
          }}
        >
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-xl font-bold text-white">E</div>
          <h1 className="text-xl font-bold text-neutral-950">EPIC SmartPOS</h1>
          <p className="mt-1 text-sm text-neutral-500">Staff sign in</p>
          <label className="mt-5 block text-xs font-semibold text-neutral-500">
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-neutral-200 px-3 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
            />
          </label>
          <label className="mt-3 block text-xs font-semibold text-neutral-500">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-neutral-200 px-3 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
            />
          </label>
          {error && <p className="mt-3 text-sm text-[#DC2626]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="mt-5 h-11 w-full rounded-lg bg-[#DC2626] text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  return children;
}
