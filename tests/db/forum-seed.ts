import { eq } from "drizzle-orm";
import { ticketMessages, tickets, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import type { Visibility } from "@/lib/tickets/rules";
import { db } from "./helpers";

export const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann Archer" };
export const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob Baker" };
export const cat = { id: "44444444-4444-4444-8444-444444444444", email: "cat@x.com", name: "Cat Cole" };
export const nameless = { id: "55555555-5555-4555-8555-555555555555", email: "nameless@x.com", name: null };
export const boss = { email: "boss@x.com", scope: "all" as const, name: "Nusrat Nova", id: "33333333-3333-4333-8333-333333333333" };

/** Three customers who can write on the forum. Call after `empty()`. */
export const people = () => db.insert(users).values([ann, bob, cat, nameless]);

export const ask = async (subject: string, visibility: Visibility = "public", who: typeof ann = ann, body = `About ${subject}`) =>
  (await mine.createTicket(db, who, { topicId: null, subject, body, priority: "normal", attachments: [], visibility })).id;

export const block = (id: string, blockedAt: Date | null = new Date()) => db.update(users).set({ blockedAt }).where(eq(users.id, id));
export const messages = (ticketId: number) => db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticketId)).orderBy(ticketMessages.id);
export const ticket = async (id: number) => (await db.select().from(tickets).where(eq(tickets.id, id)))[0];
export const removed = (messageId: number) => db.update(ticketMessages).set({ removedAt: new Date() }).where(eq(ticketMessages.id, messageId));
