import { describe, expect, it } from "vitest";
import { isPublicAddress } from "./public-address";

describe("isPublicAddress", () => {
  it("accepts public addresses", () => {
    for (const address of ["8.8.8.8", "104.18.32.7", "2606:4700::6810:2007"]) {
      expect(isPublicAddress(address), address).toBe(true);
    }
  });

  it("rejects private, local and reserved addresses", () => {
    for (const address of [
      "127.0.0.1",
      "10.1.2.3",
      "172.20.0.5",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "255.255.255.255",
      "::1",
      "::",
      "fd12:3456::1",
      "fe80::1",
      "::ffff:192.168.1.10",
    ]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
  });

  it("rejects text that isn't an address", () => {
    expect(isPublicAddress("localhost")).toBe(false);
  });
});
