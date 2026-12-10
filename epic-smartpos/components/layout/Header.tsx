"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, User } from "lucide-react";
import StaffMenu from "./StaffMenu";

export default function Header() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen]);

  const clock = now
    ? now.toLocaleString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <header className="z-40 flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 md:px-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-lg font-bold text-white">
          E
        </div>
        <div>
          <h1 className="text-base font-bold leading-tight text-neutral-950">EPIC SmartPOS</h1>
          <p className="text-xs text-neutral-500">Billing register</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Counter open</p>
          <p className="text-sm font-medium text-neutral-700" suppressHydrationWarning>
            {clock}
          </p>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full p-1 hover:bg-neutral-100"
            aria-expanded={profileOpen}
            aria-label="Open cashier menu"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white">
              <User size={18} />
            </span>
            <ChevronDown size={16} className="hidden text-neutral-500 sm:block" />
          </button>

          {profileOpen && <StaffMenu onClose={() => setProfileOpen(false)} />}
        </div>
      </div>
    </header>
  );
}
