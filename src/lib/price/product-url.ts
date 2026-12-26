const TRACKING_PARAM = /^(utm_.+|mc_.+|_ga|_gl|gclid|gbraid|wbraid|dclid|fbclid|msclkid|yclid|igshid|srsltid)$/i;

/**
 * Returns the link in the one form the app stores, so the same product pasted with different tracking
 * parameters is saved once. Returns null for anything that isn't a web page address.
 */
export function normalizeProductUrl(input: string): URL | null {
  const text = input.trim();
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || !url.hostname.includes(".")) return null;

  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  if (url.search === "?") url.search = "";
  return url;
}

export function storeName(url: URL): string {
  return url.hostname.replace(/^www\./, "");
}
