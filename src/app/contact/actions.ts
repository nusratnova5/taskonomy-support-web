"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { Refused } from "@/db/conversation";
import { hit } from "@/db/rate-limit";
import * as mine from "@/db/tickets";
import { HOUR, parentId, required, TOO_MANY, type FormState } from "@/lib/form";
import { tellCustomer, tellReply, tellTeam } from "@/lib/mail/notify";
import { visitorAddress } from "@/lib/visitor";

const request = z.object({
  name: required(100, "name"),
  email: z.email("Enter a valid email address.").max(200),
  message: required(5000, "message"),
});

/** "a+tag@x.com" reaches the same inbox as "a@x.com". */
const inbox = (email: string) => email.toLowerCase().replace(/\+[^@]*@/, "@");

export async function submitContact(state: FormState, data: FormData): Promise<FormState> {
  const done = { sent: (state.sent ?? 0) + 1 };
  // A field people cannot see. Only scripts fill it in; tell them nothing.
  if (data.get("website")) return done;
  const parsed = request.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, message } = parsed.data;

  const db = getDb();
  const allowed =
    (await hit(db, `contact-ip:${await visitorAddress()}`, 5, HOUR)) &&
    (await hit(db, `contact-to:${inbox(email)}`, 3, HOUR)) &&
    (await hit(db, "contact-all", 300, HOUR));
  if (!allowed) return { error: TOO_MANY };

  const ticket = await mine.createGuestTicket(db, { name, email, body: message });
  tellCustomer("received", ticket);
  tellTeam("new", ticket);
  return { ...done, message: `Thank you. Your request is #${ticket.id}. We will email you a private link to it.` };
}

export async function replyToRequest(state: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ token: z.string().max(100), body: required(10_000, "message"), parentId }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  const ticket = await mine.getGuestTicket(db, parsed.data.token);
  if (!ticket) return { error: "This link has expired. Please use the contact form again." };
  if (!(await hit(db, `reply-guest:${ticket.id}`, 20, HOUR))) return { error: TOO_MANY };
  await mine.closeStale(db);
  let updated;
  try {
    updated = await mine.replyAsGuest(db, parsed.data.token, parsed.data.body, parsed.data.parentId);
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    throw error;
  }
  if (!updated) return { error: "This request is closed. Please use the contact form again." };
  tellReply(updated, "customer");
  const { refresh } = await import("next/cache");
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}
