const parisMonth = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
});

/** "2026-12" for the month of this date in Paris. */
export function toParisMonth(date: Date) {
  const parts = parisMonth.formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}`;
}

/** Most recent first, including the current month. */
export function listRecentMonths(now: Date, count: number) {
  const [year, month] = toParisMonth(now).split("-").map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, month - 1 - index, 1)).toISOString().slice(0, 7),
  );
}
