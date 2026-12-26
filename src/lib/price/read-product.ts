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

export function readProductFromHtml(html: string): ProductInfo | null {
  for (const node of jsonLdNodes(html)) {
    if (!hasType(node, "Product")) continue;
    const offer = readOffer(node.offers);
    const title = typeof node.name === "string" ? node.name.replace(/\s+/g, " ").trim() : "";
    if (!offer || !title) continue;
    return { title, imageUrl: readImage(node.image), ...offer };
  }
  return null;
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
  const name = String(value ?? "").split("/").pop() ?? "";
  if (["InStock", "LimitedAvailability", "OnlineOnly"].includes(name)) return "in_stock";
  if (["OutOfStock", "SoldOut", "Discontinued"].includes(name)) return "out_of_stock";
  return "unknown";
}

function readImage(value: unknown): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first === "string") return first;
  if (isObject(first) && typeof first.url === "string") return first.url;
  return null;
}

function hasType(node: JsonObject, type: string): boolean {
  const value = node["@type"];
  return Array.isArray(value) ? value.includes(type) : value === type;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
