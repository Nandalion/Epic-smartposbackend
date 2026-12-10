"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bluetooth, Printer, ReceiptText, UserRound } from "lucide-react";
import {
  canUseBluetooth,
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  loadPrinterConfig,
  printTestPage,
  printerSupportMessage,
  setPaperSize,
  type PaperSize,
  type PrinterSettings,
} from "@/lib/printer";
import { signOut } from "firebase/auth";
import { clientAuth, firebaseConfigured } from "@/lib/firebase";
import { loadStaffProfile, saveStaffProfile, type StaffProfile } from "@/lib/staff";

type Category = "printer" | "profile";

const categories: { id: Category | "billing"; label: string; icon: typeof ReceiptText }[] = [
  { id: "billing", label: "View billing", icon: ReceiptText },
  { id: "printer", label: "Printer", icon: Printer },
  { id: "profile", label: "Profile", icon: UserRound },
];

export default function StaffMenu({ onClose }: { onClose: () => void }) {
  const [category, setCategory] = useState<Category>("printer");
  const [printer, setPrinter] = useState<PrinterSettings | null>(null);
  const [paper, setPaper] = useState<PaperSize>("58mm");
  const [printerMessage, setPrinterMessage] = useState<string | null>(null);
  const [printerBusy, setPrinterBusy] = useState(false);
  const [profile, setProfile] = useState<StaffProfile>({ name: "Cashier", counter: "Front counter" });
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    const config = loadPrinterConfig();
    setPaper(config.paper);
    setPrinter(config.deviceId ? config : null);
    setProfile(loadStaffProfile());
  }, []);

  const connectPrinter = async () => {
    setPrinterBusy(true);
    setPrinterMessage(null);
    try {
      const saved = await connectBluetoothPrinter();
      setPrinter(saved);
      setPrinterMessage(saved ? `Connected to ${saved.deviceName}.` : "Printer connected.");
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") return;
      setPrinterMessage(error instanceof Error ? error.message : "Could not connect the printer.");
    } finally {
      setPrinterBusy(false);
    }
  };

  const testPrinter = async () => {
    setPrinterBusy(true);
    setPrinterMessage(null);
    try {
      await printTestPage();
      setPrinterMessage(`Test page sent to the ${loadPrinterConfig().paper} printer.`);
    } catch (error) {
      setPrinterMessage(error instanceof Error ? error.message : "Test print failed.");
    } finally {
      setPrinterBusy(false);
    }
  };

  return (
    <div className="absolute right-0 top-12 z-50 flex max-h-[min(32rem,calc(100vh-5rem))] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="grid shrink-0 grid-cols-3 border-b border-neutral-100">
          {categories.map((item) => {
            const Icon = item.icon;
            const selected = item.id !== "billing" && category === item.id;
            if (item.id === "billing") {
              return (
                <Link
                  key={item.id}
                  href="/billing"
                  onClick={onClose}
                  className="flex flex-col items-center gap-1 px-2 py-3 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-50"
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== "billing") setCategory(item.id);
                }}
                className={`flex flex-col items-center gap-1 px-2 py-3 text-[11px] font-semibold ${
                  selected ? "bg-red-50 text-[#DC2626]" : "text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>

        {category === "printer" && (
          <div className="space-y-3 overflow-y-auto p-3">
            <div className="rounded-xl bg-neutral-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Paper size</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["58mm", "80mm"] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setPaperSize(size);
                      setPaper(size);
                    }}
                    className={`h-11 rounded-lg text-sm font-semibold ${
                      paper === size ? "bg-[#DC2626] text-white" : "bg-white text-neutral-800"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3">
              <div className="flex items-center gap-2">
                <Bluetooth size={16} className="text-[#DC2626]" />
                <p className="text-sm font-semibold text-neutral-950">
                  {printer ? printer.deviceName : "Printer disconnected"}
                </p>
              </div>
              <p className="mt-1 text-xs leading-5 text-neutral-500">{printerSupportMessage()}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={printerBusy || !canUseBluetooth()}
                  onClick={() => void connectPrinter()}
                  className="h-11 rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                >
                  {printer ? "Change printer" : "Connect printer"}
                </button>
                <button
                  type="button"
                  disabled={printerBusy || !printer}
                  onClick={() => void testPrinter()}
                  className="h-11 rounded-lg border border-neutral-200 px-3 text-xs font-semibold disabled:opacity-40"
                >
                  Test print
                </button>
                {printer && (
                  <button
                    type="button"
                    onClick={() => {
                      disconnectBluetoothPrinter();
                      setPrinter(null);
                      setPrinterMessage("Printer disconnected. Paper size is kept.");
                    }}
                    className="h-11 rounded-lg px-3 text-xs font-semibold text-neutral-500 hover:bg-neutral-100"
                  >
                    Disconnect
                  </button>
                )}
              </div>
              {printerMessage && <p className="mt-2 text-xs text-neutral-600">{printerMessage}</p>}
            </div>
          </div>
        )}

        {category === "profile" && (
          <form
            className="space-y-3 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveStaffProfile(profile);
              setProfileSaved(true);
            }}
          >
            <label className="block text-xs font-semibold text-neutral-500">
              Cashier name
              <input
                value={profile.name}
                onChange={(event) => {
                  setProfileSaved(false);
                  setProfile({ ...profile, name: event.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
              />
            </label>
            <label className="block text-xs font-semibold text-neutral-500">
              Counter
              <input
                value={profile.counter}
                onChange={(event) => {
                  setProfileSaved(false);
                  setProfile({ ...profile, counter: event.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm font-normal text-neutral-950 outline-none focus:border-[#DC2626]"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#DC2626] py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Save profile
            </button>
            {profileSaved && <p className="text-xs text-emerald-700">Profile saved on this counter.</p>}
            {process.env.NEXT_PUBLIC_AUTH_DISABLED === "true" ? null : (
              <button
                type="button"
                onClick={() => {
                  if (firebaseConfigured()) void signOut(clientAuth());
                  onClose();
                }}
                className="w-full rounded-lg py-2 text-sm font-semibold text-neutral-500 hover:bg-neutral-100"
              >
                Sign out
              </button>
            )}
          </form>
        )}
    </div>
  );
}
