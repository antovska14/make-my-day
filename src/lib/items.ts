import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { priceCheck, product, trackedItem } from "@/db/schema";
import type { ProductInfo } from "@/lib/price/read-product";

export type SavedProduct = typeof product.$inferSelect;

/** Saves a successful reading of a product page: the product's latest state plus a price check. */
export async function saveProductReading(reading: {
  url: string;
  store: string;
  product: ProductInfo;
}): Promise<SavedProduct> {
  const { url, store, product: info } = reading;
  const now = new Date();
  const latest = {
    store,
    title: info.title,
    imageUrl: info.imageUrl,
    currency: info.currency,
    lastPriceCents: info.priceCents,
    lastAvailability: info.availability,
    lastCheckedAt: now,
    lastSuccessAt: now,
    consecutiveFailures: 0,
  };

  return db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(product)
      .values({ id: randomUUID(), url, ...latest })
      .onConflictDoUpdate({ target: product.url, set: latest })
      .returning();
    await tx.insert(priceCheck).values({
      id: randomUUID(),
      productId: saved.id,
      checkedAt: now,
      ok: true,
      priceCents: info.priceCents,
      currency: info.currency,
      availability: info.availability,
    });
    return saved;
  });
}

export async function isTrackingUrl(userId: string, url: string): Promise<boolean> {
  const [row] = await db
    .select({ id: trackedItem.id })
    .from(trackedItem)
    .innerJoin(product, eq(product.id, trackedItem.productId))
    .where(and(eq(trackedItem.userId, userId), eq(product.url, url)))
    .limit(1);
  return Boolean(row);
}

export type TrackResult = { status: "added"; title: string } | { status: "already_tracked" } | { status: "missing" };

export async function trackProduct(userId: string, productId: string): Promise<TrackResult> {
  const [found] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
  if (!found) return { status: "missing" };

  const inserted = await db
    .insert(trackedItem)
    .values({ id: randomUUID(), userId, productId, priceAtAddCents: found.lastPriceCents })
    .onConflictDoNothing()
    .returning({ id: trackedItem.id });
  return inserted.length > 0 ? { status: "added", title: found.title } : { status: "already_tracked" };
}

export async function untrackItem(userId: string, itemId: string): Promise<void> {
  await db.delete(trackedItem).where(and(eq(trackedItem.id, itemId), eq(trackedItem.userId, userId)));
}

export async function listTrackedItems(userId: string) {
  return db
    .select({
      id: trackedItem.id,
      addedAt: trackedItem.addedAt,
      priceAtAddCents: trackedItem.priceAtAddCents,
      url: product.url,
      store: product.store,
      title: product.title,
      imageUrl: product.imageUrl,
      currency: product.currency,
      priceCents: product.lastPriceCents,
      availability: product.lastAvailability,
      checkedAt: product.lastSuccessAt,
    })
    .from(trackedItem)
    .innerJoin(product, eq(product.id, trackedItem.productId))
    .where(eq(trackedItem.userId, userId))
    .orderBy(desc(trackedItem.addedAt));
}

export type TrackedItem = Awaited<ReturnType<typeof listTrackedItems>>[number];
