import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readProductFromHtml } from "./read-product";

const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

const jsonLd = (data: unknown) =>
  `<html><head><script type="application/ld+json">${JSON.stringify(data)}</script></head></html>`;

describe("readProductFromHtml", () => {
  it("reads a Technopolis product page", () => {
    expect(readProductFromHtml(fixture("technopolis-804288.html"))).toEqual({
      title: "Прахосмукачка робот ROBOROCK QR 798 ПОЧИСТВАНЕ С МОП, КАРТОГРАФИРАНЕ",
      imageUrl: "https://api.technopolis.bg/medias/Product-details-main-804288.jpg",
      priceCents: 39900,
      currency: "EUR",
      availability: "in_stock",
    });
  });

  it("reads a product nested in @graph with an AggregateOffer", () => {
    const html = jsonLd({
      "@graph": [
        { "@type": "WebPage" },
        {
          "@type": ["Product", "Thing"],
          name: "Kettle",
          image: { url: "https://example.com/kettle.jpg" },
          offers: { "@type": "AggregateOffer", lowPrice: 24.5, priceCurrency: "EUR", availability: "OutOfStock" },
        },
      ],
    });

    expect(readProductFromHtml(html)).toEqual({
      title: "Kettle",
      imageUrl: "https://example.com/kettle.jpg",
      priceCents: 2450,
      currency: "EUR",
      availability: "out_of_stock",
    });
  });

  it("skips a malformed block and reads the next one", () => {
    const html =
      `<script type="application/ld+json">{not json</script>` +
      jsonLd({ "@type": "Product", name: "Lamp", offers: [{ price: "1 299,90", priceCurrency: "EUR" }] });

    expect(readProductFromHtml(html)).toMatchObject({ title: "Lamp", priceCents: 129990, availability: "unknown" });
  });

  it("reads Open Graph price tags when the page has no JSON-LD product", () => {
    const html = `<head>
      <meta property="og:title" content="Tom &amp; Jerry mug">
      <meta content="/images/mug.jpg" property="og:image">
      <meta property='product:price:amount' content='12,90'>
      <meta property="product:price:currency" content="EUR">
      <meta property="product:availability" content="out of stock">
    </head>`;

    expect(readProductFromHtml(html, new URL("https://shop.example.com/mugs/tom-and-jerry"))).toEqual({
      title: "Tom & Jerry mug",
      imageUrl: "https://shop.example.com/images/mug.jpg",
      priceCents: 1290,
      currency: "EUR",
      availability: "out_of_stock",
    });
  });

  it("resolves a relative JSON-LD image and drops one that isn't a web address", () => {
    const page = new URL("https://shop.example.com/p/1");
    const product = (image: unknown) =>
      readProductFromHtml(
        jsonLd({ "@type": "Product", name: "Fan &#8211; 40 cm", image, offers: { price: 30, priceCurrency: "EUR" } }),
        page,
      );

    expect(product("//cdn.example.com/fan.jpg")).toMatchObject({
      title: "Fan – 40 cm",
      imageUrl: "https://cdn.example.com/fan.jpg",
    });
    expect(product("javascript:alert(1)")?.imageUrl).toBeNull();
  });

  it("returns null when the page has no product price", () => {
    expect(readProductFromHtml(jsonLd({ "@type": "Product", name: "No offer" }))).toBeNull();
    expect(readProductFromHtml("<html><body>Nothing here</body></html>")).toBeNull();
  });
});
