export function formatBillNumber(prefix: string, sequence: number) {
  return `${prefix}-${String(sequence).padStart(4, "0")}`;
}

export function dailyBillSequence(
  today: string,
  dayCounter: number | undefined,
  legacy?: { day?: string; next?: number },
) {
  if (Number.isFinite(dayCounter) && (dayCounter as number) >= 1) return dayCounter as number;
  if (legacy?.day === today && Number(legacy.next) >= 1) return Number(legacy.next);
  if (!legacy?.day && Number(legacy?.next) >= 1) return Number(legacy?.next);
  return 1;
}
