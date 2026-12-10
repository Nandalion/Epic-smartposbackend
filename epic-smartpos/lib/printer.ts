import { serviceLines, type SaleRecord } from "./billing";
import { inr } from "./money";
import { OUTLET } from "./outlet";

const STORAGE_KEY = "epic-smartpos.printer";

export type PaperSize = "58mm" | "80mm";

export function lineWidth(paper: PaperSize = loadPrinterConfig().paper) {
  return paper === "80mm" ? 48 : 32;
}

const PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
];

export interface PrinterSettings {
  paper: PaperSize;
  deviceName: string;
  deviceId: string;
}

interface WritableCharacteristic {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValue: (value: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
}

interface GattServer {
  connect: () => Promise<GattServer>;
  getPrimaryServices: () => Promise<{ getCharacteristics: () => Promise<WritableCharacteristic[]> }[]>;
  connected?: boolean;
}

interface PrinterDevice {
  id: string;
  name?: string;
  gatt?: GattServer;
}

interface BluetoothApi {
  requestDevice: (options: {
    acceptAllDevices: boolean;
    optionalServices: string[];
  }) => Promise<PrinterDevice>;
  getDevices?: () => Promise<PrinterDevice[]>;
}

let activeDevice: PrinterDevice | null = null;
let writeChar: WritableCharacteristic | null = null;

function bluetooth(): BluetoothApi | null {
  if (typeof navigator === "undefined") return null;
  return (navigator as Navigator & { bluetooth?: BluetoothApi }).bluetooth ?? null;
}

export function canUseBluetooth() {
  return bluetooth() !== null;
}

export function loadPrinterConfig(): PrinterSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { paper: "58mm", deviceName: "", deviceId: "" };
    const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
    return {
      paper: parsed.paper === "80mm" ? "80mm" : "58mm",
      deviceName: parsed.deviceName || "",
      deviceId: parsed.deviceId || "",
    };
  } catch {
    return { paper: "58mm", deviceName: "", deviceId: "" };
  }
}

export function loadPrinterSettings(): PrinterSettings | null {
  const config = loadPrinterConfig();
  if (!config.deviceId) return null;
  return config;
}

export function setPaperSize(paper: PaperSize) {
  const config = loadPrinterConfig();
  savePrinterSettings({ ...config, paper });
}

export function savePrinterSettings(settings: PrinterSettings | null) {
  if (!settings) {
    const paper = loadPrinterConfig().paper;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ paper, deviceName: "", deviceId: "" }));
    activeDevice = null;
    writeChar = null;
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function disconnectBluetoothPrinter() {
  activeDevice = null;
  writeChar = null;
  const paper = loadPrinterConfig().paper;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ paper, deviceName: "", deviceId: "" }));
}

async function findWritable(server: GattServer) {
  const services = await server.getPrimaryServices();
  for (const service of services) {
    const characteristics = await service.getCharacteristics();
    const match = characteristics.find(
      (item) => item.properties.write || item.properties.writeWithoutResponse
    );
    if (match) return match;
  }
  return null;
}

async function connectDevice(device: PrinterDevice) {
  if (!device.gatt) throw new Error("This device cannot receive a print job.");
  const server = await device.gatt.connect();
  const characteristic = await findWritable(server);
  if (!characteristic) throw new Error("The printer did not open a print channel. Try connecting again.");
  activeDevice = device;
  writeChar = characteristic;
  savePrinterSettings({
    paper: loadPrinterConfig().paper,
    deviceName: device.name || "Bluetooth printer",
    deviceId: device.id,
  });
}

export async function connectBluetoothPrinter() {
  const api = bluetooth();
  if (!api) throw new Error("Bluetooth printing needs Chrome on this counter.");
  const device = await api.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICES,
  });
  await connectDevice(device);
  return loadPrinterSettings();
}

export async function reconnectBluetoothPrinter() {
  const settings = loadPrinterSettings();
  if (!settings) throw new Error("Connect a Bluetooth printer first.");
  if (writeChar && activeDevice?.gatt?.connected) return settings;
  const api = bluetooth();
  const known = (await api?.getDevices?.())?.find((device) => device.id === settings.deviceId);
  if (!known) throw new Error("Connect the printer again from Printer.");
  await connectDevice(known);
  return loadPrinterSettings();
}

export function forgetBluetoothPrinter() {
  activeDevice = null;
  writeChar = null;
  savePrinterSettings(null);
}

function textBytes(value: string) {
  return new TextEncoder().encode(value.replaceAll("₹", "Rs "));
}

function concat(parts: Uint8Array[]) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function row(left: string, right = "") {
  const width = lineWidth();
  if (!right) return `${left.slice(0, width)}\n`;
  const room = Math.max(1, width - right.length);
  return `${left.slice(0, room - 1).padEnd(room, " ")}${right}\n`;
}

function receiptBytes(lines: string[]) {
  const init = new Uint8Array([0x1b, 0x40]);
  const center = new Uint8Array([0x1b, 0x61, 0x01]);
  const left = new Uint8Array([0x1b, 0x61, 0x00]);
  const feed = new Uint8Array([0x1b, 0x64, 0x03]);
  const cut = new Uint8Array([0x1d, 0x56, 0x00]);
  return concat([
    init,
    center,
    textBytes(`${OUTLET.legalName}\n${OUTLET.subtitle}\n`),
    left,
    textBytes(`${lines.join("")}\n`),
    feed,
    cut,
  ]);
}

export function salePrintLines(sale: SaleRecord) {
  const when = new Date(sale.closedAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const lines = [
    row(sale.number, when),
    ...serviceLines(sale).map((line) => row(line)),
    sale.customerName ? row(sale.customerName) : "",
    "--------------------------------\n",
    ...sale.items.flatMap((item) => [
      row(`${item.name} x${item.quantity}`, inr(item.price * item.quantity, 0)),
      item.note?.trim() ? row(`  ${item.note.trim()}`) : "",
    ]),
    "--------------------------------\n",
    row("Subtotal", inr(sale.totals.subtotal, 0)),
    sale.totals.parcel ? row("Parcel", inr(sale.totals.parcel, 0)) : "",
    sale.totals.tax ? row("Tax", inr(sale.totals.tax, 0)) : "",
    sale.totals.discount ? row("Discount", `-${inr(sale.totals.discount, 0)}`) : "",
    sale.totals.extra ? row("Extra", inr(sale.totals.extra, 0)) : "",
    row("TOTAL", inr(sale.totals.payable, 0)),
    sale.changeDue ? row("Change", inr(sale.changeDue, 0)) : "",
    "\nThank you. Visit again.\n",
  ];
  return lines.filter(Boolean);
}

async function writeBytes(bytes: Uint8Array) {
  if (!writeChar) throw new Error("Printer is not connected.");
  const size = 180;
  for (let index = 0; index < bytes.length; index += size) {
    const chunk = bytes.slice(index, index + size);
    if (writeChar.properties.writeWithoutResponse && writeChar.writeValueWithoutResponse) {
      await writeChar.writeValueWithoutResponse(chunk);
    } else {
      await writeChar.writeValue(chunk);
    }
  }
}

export async function sendPrinterLines(lines: string[]) {
  await reconnectBluetoothPrinter();
  await writeBytes(receiptBytes(lines));
}

export async function printSaleBluetooth(sale: SaleRecord) {
  await sendPrinterLines(salePrintLines(sale));
}

export async function printTestPage() {
  const paper = loadPrinterConfig().paper;
  const when = new Date().toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit" });
  await sendPrinterLines([row(`${paper} Bluetooth`), row("Test print", when), "\nPrinter is ready.\n"]);
}

export function printerSupportMessage() {
  if (typeof navigator === "undefined") return "Printer support is checked in the browser.";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (ios) {
    return "iPhone and iPad use the browser print sheet. Safari cannot connect a Bluetooth receipt printer.";
  }
  if (!canUseBluetooth()) {
    return "This browser cannot connect Bluetooth printers. Use the print dialog for a USB or network printer. Chrome on Windows, macOS, or Android can connect a compatible ESC/POS printer.";
  }
  return "Chrome can connect a compatible Bluetooth ESC/POS printer on HTTPS or localhost. If the printer does not connect, use the browser print dialog.";
}
