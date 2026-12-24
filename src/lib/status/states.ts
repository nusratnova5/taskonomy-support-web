export type ComponentState = "operational" | "degraded" | "down";

export const COMPONENT_LABEL: Record<ComponentState, string> = { operational: "Working", degraded: "Degraded", down: "Down" };

export const worst = (states: ComponentState[]): ComponentState =>
  states.includes("down") ? "down" : states.includes("degraded") ? "degraded" : "operational";

const HEADLINE: Record<ComponentState, string> = {
  operational: "Everything is working",
  degraded: "Some parts are slower or partly affected",
  down: "Part of this support site is not working",
};

export const headline = (overall: ComponentState) => HEADLINE[overall];

/** Today as "2026-12-21" where the team is. */
export const today = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
