/**
 * How much one customer may post. Admins change these under Limits; the numbers here hold until they do.
 * Sign-in, emails, the contact form, uploads and search have fixed limits of their own, because they protect the site.
 */
import { DAY, HOUR } from "@/lib/dates";

type Rule = {
  label: string;
  hint: string;
  amount: number;
  per: "day" | "hour";
  /** Names the counter in `rate_events`. */
  counter: string;
  /** Told to someone who has reached it. */
  reached: (amount: number) => string;
  /** Whether every post sends the team an email. */
  emails: boolean;
};

const many = (amount: number, one: string, more = `${one}s`) => `${amount.toLocaleString("en-GB")} ${amount === 1 ? one : more}`;

export const LIMIT_KEYS = ["publicTickets", "tickets", "ownReplies", "forumReplies", "likes"] as const;
export type LimitKey = (typeof LIMIT_KEYS)[number];

export const LIMITS: Record<LimitKey, Rule> = {
  publicTickets: {
    label: "Public tickets",
    hint: "New tickets one customer can post in the community.",
    amount: 5,
    per: "day",
    counter: "forum-ticket",
    reached: (amount) => `You can open ${many(amount, "public ticket")} a day. Send it privately to our team instead, or try again tomorrow.`,
    emails: true,
  },
  tickets: {
    label: "All new tickets",
    hint: "Public and private together, for one customer.",
    amount: 10,
    per: "hour",
    counter: "ticket",
    reached: (amount) => `You can open ${many(amount, "ticket")} an hour. Please try again later.`,
    emails: true,
  },
  ownReplies: {
    label: "Replies on their own tickets",
    hint: "Public and private together.",
    amount: 30,
    per: "hour",
    counter: "reply",
    reached: (amount) => `You can post ${many(amount, "reply", "replies")} an hour on your own tickets. Please try again later.`,
    emails: true,
  },
  forumReplies: {
    label: "Replies on other people’s tickets",
    hint: "In the community.",
    amount: 20,
    per: "hour",
    counter: "forum-reply",
    reached: (amount) => `You can post ${many(amount, "reply", "replies")} an hour on other people’s tickets. Please try again later.`,
    emails: true,
  },
  likes: {
    label: "Likes",
    hint: "Taking a like back counts too.",
    amount: 100,
    per: "hour",
    counter: "forum-like",
    reached: (amount) => `You can like or unlike ${many(amount, "time")} an hour. Please try again later.`,
    emails: false,
  },
};

export const MAX_LIMIT = 1000;
export const PERIOD = { day: { ms: DAY, label: "a day" }, hour: { ms: HOUR, label: "an hour" } };

export type Limit = { on: boolean; amount: number };
export type Limits = Record<LimitKey, Limit>;

export const sayLimit = (key: LimitKey, { on, amount }: Limit) => (on ? `${amount.toLocaleString("en-GB")} ${PERIOD[LIMITS[key].per].label}` : "no limit");
