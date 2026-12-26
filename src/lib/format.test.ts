import { describe, expect, it } from "vitest";
import { formatDateTime, formatPrice } from "./format";

describe("formatPrice", () => {
  it("writes prices in the store's currency", () => {
    expect(formatPrice(39900, "EUR")).toBe("€399.00");
    expect(formatPrice(129990, "EUR")).toBe("€1,299.90");
    expect(formatPrice(4599, "BGN")).toBe("BGN\u00a045.99");
  });

  it("falls back to the plain code for an unknown currency", () => {
    expect(formatPrice(1050, "X1")).toBe("10.50 X1");
  });
});

describe("formatDateTime", () => {
  it("shows Sofia time", () => {
    expect(formatDateTime(new Date("2026-12-26T07:00:00Z"))).toBe("26 Dec, 09:00");
  });
});
