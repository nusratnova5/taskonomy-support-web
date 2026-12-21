/** "3 December 2026", from a date or a "2026-12-03" string. */
export const day = (value: Date | string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
