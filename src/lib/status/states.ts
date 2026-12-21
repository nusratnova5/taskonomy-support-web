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
