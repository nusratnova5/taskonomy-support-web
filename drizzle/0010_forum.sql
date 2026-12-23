CREATE TABLE "message_likes" (
	"message_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_likes_message_id_user_id_pk" PRIMARY KEY("message_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "message_likes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD COLUMN "author_id" uuid;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD COLUMN "parent_id" integer;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD COLUMN "removed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "visibility" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "message_likes" ADD CONSTRAINT "message_likes_message_id_ticket_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."ticket_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_likes" ADD CONSTRAINT "message_likes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "message_likes_user_idx" ON "message_likes" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticket_id_key" UNIQUE("ticket_id","id");--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_parent_fk" FOREIGN KEY ("ticket_id","parent_id") REFERENCES "public"."ticket_messages"("ticket_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tickets_public_idx" ON "tickets" USING btree ("created_at") WHERE "tickets"."visibility" = 'public';--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_visibility_check" CHECK ("tickets"."visibility" in ('private', 'public'));--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_public_owner_check" CHECK ("tickets"."visibility" = 'private' or "tickets"."requester_id" is not null);