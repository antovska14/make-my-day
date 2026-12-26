import { isPublicAddress, resolveHost } from "./public-address";

export type PageFetchFailure =
  | "blocked_address"
  | "unreachable"
  | "not_found"
  | "refused"
  | "not_html"
  | "too_large"
  | "too_many_redirects";

export class PageFetchError extends Error {
  constructor(
    readonly reason: PageFetchFailure,
    message: string,
  ) {
    super(message);
    this.name = "PageFetchError";
  }
}

const MAX_REDIRECTS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "bg,en;q=0.8",
};

/**
 * Loads a store page the way a browser would, following redirects by hand so every hop is checked to
 * point at the public internet. The e2e tests serve their store pages locally and set
 * ALLOW_PRIVATE_PRODUCT_HOSTS to reach them.
 */
export async function fetchPage(start: URL): Promise<{ url: URL; html: string }> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = start;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(url.hostname);

    let response: Response;
    try {
      response = await fetch(url, { headers: REQUEST_HEADERS, redirect: "manual", signal, cache: "no-store" });
    } catch (error) {
      throw new PageFetchError("unreachable", `${url.host}: ${errorMessage(error)}`);
    }

    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      url = new URL(location, url);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new PageFetchError("unreachable", `Redirect to ${url.protocol} is not followed`);
      }
      continue;
    }

    if (response.status === 404 || response.status === 410) {
      await response.body?.cancel();
      throw new PageFetchError("not_found", `${url.host} answered ${response.status}`);
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new PageFetchError("refused", `${url.host} answered ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !/html|xml/i.test(contentType)) {
      await response.body?.cancel();
      throw new PageFetchError("not_html", `${url.host} sent ${contentType}`);
    }

    return { url, html: await readText(response, contentType) };
  }

  throw new PageFetchError("too_many_redirects", `More than ${MAX_REDIRECTS} redirects from ${start.host}`);
}

async function assertPublicHost(hostname: string): Promise<void> {
  if (process.env.ALLOW_PRIVATE_PRODUCT_HOSTS === "true") return;

  let addresses: string[];
  try {
    addresses = await resolveHost(hostname);
  } catch (error) {
    throw new PageFetchError("unreachable", `${hostname}: ${errorMessage(error)}`);
  }
  if (addresses.length === 0 || !addresses.every(isPublicAddress)) {
    throw new PageFetchError("blocked_address", `${hostname} is not on the public internet`);
  }
}

async function readText(response: Response, contentType: string): Promise<string> {
  if (Number(response.headers.get("content-length")) > MAX_BYTES) {
    await response.body?.cancel();
    throw new PageFetchError("too_large", "The page is larger than 5 MB");
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new PageFetchError("too_large", "The page is larger than 5 MB");
    }
    chunks.push(value);
  }

  return decoder(contentType).decode(Buffer.concat(chunks));
}

function decoder(contentType: string): TextDecoder {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8");
  } catch {
    return new TextDecoder("utf-8");
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    return `${error.message}${cause}`;
  }
  return String(error);
}
