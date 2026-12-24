CREATE TABLE "pictures" (
	"id" uuid PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"uploader" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pictures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "article_ratings" ADD COLUMN "comment" text;