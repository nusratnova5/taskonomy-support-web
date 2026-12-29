ALTER TABLE "tickets" ADD COLUMN "requester_seen" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Everything written before this counts as seen, so nobody starts with every ticket marked new.
UPDATE "tickets" t SET "requester_seen" = (SELECT coalesce(max(m."id"), 0) FROM "ticket_messages" m WHERE m."ticket_id" = t."id");
