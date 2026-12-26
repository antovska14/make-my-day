import { describe, expect, it } from "vitest";
import { normalizeProductUrl, storeName } from "./product-url";

const normalized = (input: string) => normalizeProductUrl(input)?.href ?? null;

describe("normalizeProductUrl", () => {
  it("drops tracking parameters and the fragment, and sorts what is left", () => {
    expect(
      normalized("https://WWW.Technopolis.bg/bg/p/804288?utm_source=viber&size=xl&fbclid=abc&color=red#reviews"),
    ).toBe("https://www.technopolis.bg/bg/p/804288?color=red&size=xl");
  });

  it("drops the question mark when only tracking parameters were there", () => {
    expect(normalized("https://shop.example.com/kettle?utm_medium=email&gclid=1")).toBe("https://shop.example.com/kettle");
  });

  it("adds https:// to a link pasted without it", () => {
    expect(normalized("  technopolis.bg/bg/p/804288 ")).toBe("https://technopolis.bg/bg/p/804288");
  });

  it("rejects anything that isn't a web page address", () => {
    expect(normalized("")).toBeNull();
    expect(normalized("not a link")).toBeNull();
    expect(normalized("ftp://example.com/file")).toBeNull();
    expect(normalized("javascript:alert(1)")).toBeNull();
    expect(normalized("https://user:secret@example.com/")).toBeNull();
    expect(normalized("http://intranet/page")).toBeNull();
  });
});

describe("storeName", () => {
  it("names the store by its domain", () => {
    expect(storeName(new URL("https://www.technopolis.bg/bg/p/1"))).toBe("technopolis.bg");
    expect(storeName(new URL("https://shop.example.com/x"))).toBe("shop.example.com");
  });
});
