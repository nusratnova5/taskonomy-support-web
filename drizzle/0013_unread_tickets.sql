CREATE TABLE "ticket_reads" (
	"agent_email" text NOT NULL,
	"ticket_id" integer NOT NULL,
	"message_id" integer NOT NULL,
	CONSTRAINT "ticket_reads_agent_email_ticket_id_pk" PRIMARY KEY("agent_email","ticket_id")
);
--> statement-breakpoint
ALTER TABLE "ticket_reads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "unread_after" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ticket_reads" ADD CONSTRAINT "ticket_reads_agent_email_agents_email_fk" FOREIGN KEY ("agent_email") REFERENCES "public"."agents"("email") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_reads" ADD CONSTRAINT "ticket_reads_ticket_id_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ticket_reads_ticket_idx" ON "ticket_reads" USING btree ("ticket_id");--> statement-breakpoint
-- Everything written before this counts as read, so nobody starts with a wall of unread tickets.
UPDATE "agents" SET "unread_after" = (SELECT coalesce(max("id"), 0) FROM "ticket_messages");
