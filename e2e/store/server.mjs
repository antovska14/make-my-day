// A stand-in store for the e2e tests. Product pages live at /products/<slug>; the slug decides the page:
//   no-price-*  a page without product data
//   og-*        a page with only Open Graph price tags
//   sold-out-*  a product that is out of stock
//   anything    a product with JSON-LD data
// /go/<slug> redirects to the product with a tracking parameter, and POST /prices sets a price.
import { createServer } from "node:http";

const port = Number(process.env.STORE_PORT ?? 3101);
const prices = new Map();

const image = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
<rect width="240" height="240" fill="#ffffff"/><rect x="60" y="70" width="120" height="120" rx="18" fill="#0ea5e9"/>
<rect x="95" y="45" width="50" height="30" rx="8" fill="#0369a1"/></svg>`;

function titleFor(slug) {
  return slug
    .replace(/^(og|sold-out)-/, "")
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function productPage(slug) {
  const title = titleFor(slug);
  const price = prices.get(slug) ?? 39.9;
  const imageUrl = `/images/${slug}.svg`;

  if (slug.startsWith("no-price")) {
    return `<!doctype html><html><head><title>${title}</title></head><body><h1>${title}</h1></body></html>`;
  }
  if (slug.startsWith("og-")) {
    return `<!doctype html><html><head>
<meta property="og:title" content="${title}">
<meta property="og:image" content="${imageUrl}">
<meta property="product:price:amount" content="${price.toFixed(2)}">
<meta property="product:price:currency" content="EUR">
</head><body><h1>${title}</h1></body></html>`;
  }

  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    image: imageUrl,
    offers: {
      "@type": "Offer",
      price: price.toFixed(2),
      priceCurrency: "EUR",
      availability: slug.startsWith("sold-out-") ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };
  return `<!doctype html><html><head><title>${title}</title>
<script type="application/ld+json">${JSON.stringify(data)}</script></head><body><h1>${title}</h1></body></html>`;
}

createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
  const [, section, slug] = url.pathname.split("/");

  if (request.method === "POST" && url.pathname === "/prices") {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const { slug: product, price } = JSON.parse(body);
      prices.set(product, price);
      response.writeHead(204).end();
    });
    return;
  }

  if (url.pathname === "/health") {
    response.writeHead(200, { "content-type": "text/plain" }).end("ok");
  } else if (section === "products" && slug && slug !== "missing") {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(productPage(slug));
  } else if (section === "go" && slug) {
    response.writeHead(302, { location: `/products/${slug}?utm_source=newsletter` }).end();
  } else if (section === "images") {
    response.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "max-age=3600" }).end(image);
  } else {
    response.writeHead(404, { "content-type": "text/html" }).end("<h1>Not found</h1>");
  }
}).listen(port, "127.0.0.1", () => console.log(`Test store on http://127.0.0.1:${port}`));
