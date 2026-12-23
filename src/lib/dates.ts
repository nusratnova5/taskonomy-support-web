export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/** "3 December 2026", from a date or a "2026-12-03" string. */
export const day = (value: Date | string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
