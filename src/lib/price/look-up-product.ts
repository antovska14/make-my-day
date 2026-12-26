import "server-only";
import { fetchPage, PageFetchError, type PageFetchFailure } from "./fetch-page";
import { normalizeProductUrl, storeName } from "./product-url";
import { readProductFromHtml, type ProductInfo } from "./read-product";

export type LookupFailure = PageFetchFailure | "no_product";

export type ProductLookup =
  | { ok: true; url: string; store: string; product: ProductInfo }
  | { ok: false; reason: LookupFailure };

export async function lookUpProduct(url: URL): Promise<ProductLookup> {
  try {
    const page = await fetchPage(url);
    const product = readProductFromHtml(page.html, page.url);
    if (!product) {
      console.warn(`No product data on ${page.url.href}`);
      return { ok: false, reason: "no_product" };
    }

    const finalUrl = normalizeProductUrl(page.url.href) ?? page.url;
    return { ok: true, url: finalUrl.href, store: storeName(finalUrl), product };
  } catch (error) {
    if (!(error instanceof PageFetchError)) throw error;
    console.warn(`Reading ${url.href} failed: ${error.reason}: ${error.message}`);
    return { ok: false, reason: error.reason };
  }
}
