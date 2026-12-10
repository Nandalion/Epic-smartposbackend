export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toAmount(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;
  return round2(Math.max(0, amount));
}

export function inr(value: number, digits: 0 | 2 = 2) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(round2(value));
}
