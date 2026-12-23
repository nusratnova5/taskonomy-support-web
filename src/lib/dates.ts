export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

const count = (amount: number, unit: string) => `${amount} ${unit}${amount === 1 ? "" : "s"}`;
const tenth = (value: number) => Number(value.toFixed(1));

/** A number of hours in the unit that reads best: "4 minutes", "1.5 hours", "3 days". */
export function duration(hours: number | null): string {
  if (hours === null) return "No data";
  const minutes = Math.round(hours * 60);
  if (minutes < 1) return "Under 1 minute";
  if (minutes < 60) return count(minutes, "minute");
  return tenth(hours) < 48 ? count(tenth(hours), "hour") : count(tenth(hours / 24), "day");
}

/** "3 December 2026", from a date or a "2026-12-03" string. */
export const day = (value: Date | string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
