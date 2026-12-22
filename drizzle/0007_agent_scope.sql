ALTER TABLE "agents" ADD COLUMN "scope" text DEFAULT 'all' NOT NULL;--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_scope_check" CHECK ("agents"."scope" in ('all', 'assigned'));