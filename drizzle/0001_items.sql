CREATE TABLE "price_check" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"checked_at" timestamp DEFAULT now() NOT NULL,
	"ok" boolean NOT NULL,
	"price_cents" integer,
	"currency" text,
	"availability" text,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "product" (
	"id" text PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"store" text NOT NULL,
	"title" text NOT NULL,
	"image_url" text,
	"currency" text NOT NULL,
	"last_price_cents" integer NOT NULL,
	"last_availability" text NOT NULL,
	"last_checked_at" timestamp NOT NULL,
	"last_success_at" timestamp NOT NULL,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "product_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "tracked_item" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"product_id" text NOT NULL,
	"price_at_add_cents" integer NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL,
	"failure_notified_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "price_check" ADD CONSTRAINT "price_check_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracked_item" ADD CONSTRAINT "tracked_item_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracked_item" ADD CONSTRAINT "tracked_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "price_check_product_checked_idx" ON "price_check" USING btree ("product_id","checked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "tracked_item_user_product_idx" ON "tracked_item" USING btree ("user_id","product_id");--> statement-breakpoint
CREATE INDEX "tracked_item_product_idx" ON "tracked_item" USING btree ("product_id");