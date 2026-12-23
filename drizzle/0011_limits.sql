CREATE TABLE "limits" (
	"key" text PRIMARY KEY NOT NULL,
	"amount" integer NOT NULL,
	"is_on" boolean DEFAULT true NOT NULL,
	CONSTRAINT "limits_amount_check" CHECK ("limits"."amount" between 1 and 1000)
);
--> statement-breakpoint
ALTER TABLE "limits" ENABLE ROW LEVEL SECURITY;