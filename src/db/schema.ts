import { boolean, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const invite = pgTable(
  "invite",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
    tokenHash: text("token_hash").notNull().unique(),
    invitedById: text("invited_by_id").references(() => user.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("invite_email_idx").on(table.email)],
);

const availability = ["in_stock", "out_of_stock", "unknown"] as const;

/** A product page, shared by everyone who tracks it. Prices are integer cents. */
export const product = pgTable("product", {
  id: text("id").primaryKey(),
  url: text("url").notNull().unique(),
  store: text("store").notNull(),
  title: text("title").notNull(),
  imageUrl: text("image_url"),
  currency: text("currency").notNull(),
  lastPriceCents: integer("last_price_cents").notNull(),
  lastAvailability: text("last_availability", { enum: availability }).notNull(),
  lastCheckedAt: timestamp("last_checked_at").notNull(),
  lastSuccessAt: timestamp("last_success_at").notNull(),
  consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const trackedItem = pgTable(
  "tracked_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    priceAtAddCents: integer("price_at_add_cents").notNull(),
    addedAt: timestamp("added_at").notNull().defaultNow(),
    failureNotifiedAt: timestamp("failure_notified_at"),
  },
  (table) => [
    uniqueIndex("tracked_item_user_product_idx").on(table.userId, table.productId),
    index("tracked_item_product_idx").on(table.productId),
  ],
);

export const priceCheck = pgTable(
  "price_check",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    checkedAt: timestamp("checked_at").notNull().defaultNow(),
    ok: boolean("ok").notNull(),
    priceCents: integer("price_cents"),
    currency: text("currency"),
    availability: text("availability", { enum: availability }),
    error: text("error"),
  },
  (table) => [index("price_check_product_checked_idx").on(table.productId, table.checkedAt)],
);
