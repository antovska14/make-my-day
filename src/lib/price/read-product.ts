export type Availability = "in_stock" | "out_of_stock" | "unknown";

export type ProductInfo = {
  title: string;
  imageUrl: string | null;
  priceCents: number;
  currency: string;
  availability: Availability;
};

type JsonObject = Record<string, unknown>;

const JSON_LD_SCRIPT =
  /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi;

const META_TAG = /<meta\b[^>]*>/gi;
const ATTRIBUTE = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

/**
 * Reads the product from the page's JSON-LD data, or from its Open Graph price tags when it has none.
 * Relative image links are resolved against `pageUrl`.
 */
export function readProductFromHtml(html: string, pageUrl?: URL): ProductInfo | null {
  const product = readJsonLdProduct(html) ?? readMetaProduct(html);
  if (!product) return null;
  return { ...product, imageUrl: absoluteWebUrl(product.imageUrl, pageUrl) };
}

function readJsonLdProduct(html: string): ProductInfo | null {
  for (const node of jsonLdNodes(html)) {
    if (!hasType(node, "Product")) continue;
    const offer = readOffer(node.offers);
    const title = typeof node.name === "string" ? cleanText(node.name) : "";
    if (!offer || !title) continue;
    return { title, imageUrl: readImage(node.image), ...offer };
  }
  return null;
}

function readMetaProduct(html: string): ProductInfo | null {
  const meta = new Map<string, string>();
  for (const [tag] of html.matchAll(META_TAG)) {
    const attributes = new Map<string, string>();
    for (const match of tag.matchAll(ATTRIBUTE)) {
      attributes.set(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4]);
    }
    const key = (attributes.get("property") ?? attributes.get("name"))?.toLowerCase();
    const content = attributes.get("content");
    if (key && content !== undefined && !meta.has(key)) meta.set(key, decodeEntities(content));
  }

  const title = cleanText(meta.get("og:title") ?? "");
  const priceCents = parsePriceCents(meta.get("product:price:amount") ?? meta.get("og:price:amount"));
  const currency = meta.get("product:price:currency") ?? meta.get("og:price:currency");
  if (!title || priceCents === null || !currency) return null;

  return {
    title,
    imageUrl: meta.get("og:image") ?? null,
    priceCents,
    currency,
    availability: readAvailability(meta.get("product:availability") ?? meta.get("og:availability")),
  };
}

function jsonLdNodes(html: string): JsonObject[] {
  const nodes: JsonObject[] = [];
  for (const match of html.matchAll(JSON_LD_SCRIPT)) {
    try {
      collectNodes(JSON.parse(match[1]), nodes);
    } catch {
      // Stores sometimes ship malformed JSON-LD blocks; the others may still be valid.
    }
  }
  return nodes;
}

function collectNodes(value: unknown, into: JsonObject[]): void {
  if (Array.isArray(value)) {
    value.forEach((item) => collectNodes(item, into));
  } else if (isObject(value)) {
    into.push(value);
    if (value["@graph"]) collectNodes(value["@graph"], into);
  }
}

function readOffer(
  value: unknown,
): Pick<ProductInfo, "priceCents" | "currency" | "availability"> | null {
  const offers = Array.isArray(value) ? value : [value];
  for (const offer of offers) {
    if (!isObject(offer)) continue;
    const priceCents = parsePriceCents(offer.price ?? offer.lowPrice);
    const currency = typeof offer.priceCurrency === "string" ? offer.priceCurrency : null;
    if (priceCents === null || !currency) continue;
    return { priceCents, currency, availability: readAvailability(offer.availability) };
  }
  return null;
}

function parsePriceCents(value: unknown): number | null {
  const amount =
    typeof value === "number" ? value : Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

function readAvailability(value: unknown): Availability {
  const name = (String(value ?? "").split("/").pop() ?? "").replace(/[\s_-]/g, "").toLowerCase();
  if (["instock", "limitedavailability", "onlineonly"].includes(name)) return "in_stock";
  if (["outofstock", "oos", "soldout", "discontinued"].includes(name)) return "out_of_stock";
  return "unknown";
}

function readImage(value: unknown): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first === "string") return first;
  if (isObject(first) && typeof first.url === "string") return first.url;
  return null;
}

function absoluteWebUrl(value: string | null, base?: URL): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function cleanText(value: string): string {
  return decodeEntities(value).replace(/\s+/g, " ").trim();
}

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
  });
}

function hasType(node: JsonObject, type: string): boolean {
  const value = node["@type"];
  return Array.isArray(value) ? value.includes(type) : value === type;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
