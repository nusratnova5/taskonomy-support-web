import { PRIORITY_LABEL, TEAM_STATUS_LABEL, type Priority, type Status } from "./rules";

export function age(date: Date, now: Date) {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 60 * 24 * 30) return `${Math.floor(minutes / (60 * 24))}d`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** The same, in words, for readers who are not working through a queue. */
export function ago(date: Date, now: Date) {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  const say = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;
  if (minutes < 1) return "just now";
  if (minutes < 60) return say(minutes, "minute");
  if (minutes < 60 * 24) return say(Math.floor(minutes / 60), "hour");
  if (minutes < 60 * 24 * 30) return say(Math.floor(minutes / (60 * 24)), "day");
  const year = date.getUTCFullYear() === now.getUTCFullYear() ? undefined : "numeric";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year, timeZone: "UTC" });
}

/** `nameOf` turns a team member's address into their name. */
export function describeActivity(action: string, nameOf = (email: string) => email) {
  const [verb, ...rest] = action.replace(/^ticket: /, "").split(" ");
  const value = rest.join(" ");
  switch (verb) {
    case "reply":
      return "replied";
    case "note":
      return "added a team note";
    case "assignee":
      return value === "none" ? "unassigned" : `assigned to ${nameOf(value)}`;
    case "status":
      return `set status to ${TEAM_STATUS_LABEL[value as Status] ?? value}`;
    case "priority":
      return `set priority to ${PRIORITY_LABEL[value as Priority] ?? value}`;
    case "topicId":
      return "changed the topic";
    case "private":
      return "made the ticket private";
    case "public":
      return "made the ticket public";
    case "remove":
      return "removed a reply";
    case "tag":
      return `added tag ${value}`;
    case "untag":
      return `removed tag ${value}`;
    default:
      return action;
  }
}
