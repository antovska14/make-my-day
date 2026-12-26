import { connection } from "next/server";
import { readProductFromHtml } from "@/lib/price/read-product";

const PRODUCT_URL =
  "https://www.technopolis.bg/bg/Prahosmukachki-roboti/Prahosmukachka-robot-ROBOROCK-QR-798/p/804288";

const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "bg,en;q=0.8",
};

export async function GET() {
  await connection();
  const region = process.env.VERCEL_REGION ?? "local";
  const startedAt = Date.now();

  try {
    const response = await fetch(PRODUCT_URL, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(15_000),
    });
    const html = await response.text();

    return Response.json({
      region,
      httpStatus: response.status,
      finalUrl: response.url,
      durationMs: Date.now() - startedAt,
      htmlBytes: html.length,
      server: response.headers.get("server"),
      product: readProductFromHtml(html),
    });
  } catch (error) {
    return Response.json(
      {
        region,
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
      },
      { status: 502 },
    );
  }
}
