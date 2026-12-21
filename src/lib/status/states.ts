export const COMPONENT_STATES = ["operational", "degraded", "down"] as const;
export const INCIDENT_STATES = ["investigating", "identified", "monitoring", "resolved"] as const;
export type ComponentState = (typeof COMPONENT_STATES)[number];
export type IncidentState = (typeof INCIDENT_STATES)[number];

export const COMPONENT_LABEL: Record<ComponentState, string> = { operational: "Working", degraded: "Degraded", down: "Down" };
export const INCIDENT_LABEL: Record<IncidentState, string> = {
  investigating: "Investigating",
  identified: "Identified",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

export const worst = (states: ComponentState[]): ComponentState =>
  states.includes("down") ? "down" : states.includes("degraded") ? "degraded" : "operational";

const HEADLINE: Record<ComponentState, string> = {
  operational: "All parts are working",
  degraded: "Some parts are slower or partly affected",
  down: "Part of Taskonomy is down",
};

export const headline = (overall: ComponentState, openIncidents: number) =>
  overall === "operational" && openIncidents > 0 ? "There is an open incident" : HEADLINE[overall];

/** Today as "2026-12-21" where the team is. */
export const today = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
