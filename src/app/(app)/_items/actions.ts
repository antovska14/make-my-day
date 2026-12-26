"use server";

import { refresh } from "next/cache";
import { isTrackingUrl, saveProductReading, trackProduct, untrackItem } from "@/lib/items";
import { lookUpProduct, type LookupFailure } from "@/lib/price/look-up-product";
import { normalizeProductUrl } from "@/lib/price/product-url";
import type { Availability } from "@/lib/price/read-product";
import { requireUser } from "@/lib/session";

export type ItemPreview = {
  productId: string;
  url: string;
  store: string;
  title: string;
  imageUrl: string | null;
  priceCents: number;
  currency: string;
  availability: Availability;
};

export type AddItemState =
  | { status: "idle"; added?: string }
  | { status: "error"; url: string; error: string }
  | { status: "preview"; url: string; preview: ItemPreview };

const INVALID_LINK = "Paste the whole link to a product page, starting with https://.";
const ALREADY_TRACKED = "That product is already on your list.";
const GONE = "That product couldn't be added. Look it up again.";

const LOOKUP_ERRORS: Record<LookupFailure, string> = {
  blocked_address: "That page couldn't be opened. Check the link and try again.",
  unreachable: "That page couldn't be opened. Check the link and try again.",
  not_found: "The store says that page doesn't exist. Check the link.",
  refused: "The store didn't let the app read that page. Try again in a few minutes.",
  not_html: "No price was found on that page. Make sure the link opens a single product.",
  too_large: "No price was found on that page. Make sure the link opens a single product.",
  too_many_redirects: "That page couldn't be opened. Check the link and try again.",
  no_product: "No price was found on that page. Make sure the link opens a single product.",
};

export async function addItem(_previous: AddItemState, formData: FormData): Promise<AddItemState> {
  const user = await requireUser();
  const intent = formData.get("intent");

  if (intent === "cancel") return { status: "idle" };

  if (intent === "add") {
    const result = await trackProduct(user.id, String(formData.get("productId") ?? ""));
    if (result.status === "missing") return { status: "error", url: "", error: GONE };
    if (result.status === "already_tracked") return { status: "error", url: "", error: ALREADY_TRACKED };
    refresh();
    return { status: "idle", added: result.title };
  }

  const input = String(formData.get("url") ?? "");
  const url = normalizeProductUrl(input);
  if (!url) return { status: "error", url: input, error: INVALID_LINK };
  if (await isTrackingUrl(user.id, url.href)) return { status: "error", url: input, error: ALREADY_TRACKED };

  const lookup = await lookUpProduct(url);
  if (!lookup.ok) return { status: "error", url: input, error: LOOKUP_ERRORS[lookup.reason] };
  if (await isTrackingUrl(user.id, lookup.url)) return { status: "error", url: input, error: ALREADY_TRACKED };

  const saved = await saveProductReading(lookup);
  return {
    status: "preview",
    url: input,
    preview: {
      productId: saved.id,
      url: saved.url,
      store: saved.store,
      title: saved.title,
      imageUrl: saved.imageUrl,
      priceCents: saved.lastPriceCents,
      currency: saved.currency,
      availability: saved.lastAvailability,
    },
  };
}

export async function removeItem(formData: FormData): Promise<void> {
  const user = await requireUser();
  await untrackItem(user.id, String(formData.get("itemId") ?? ""));
  refresh();
}
