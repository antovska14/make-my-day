import { describe, expect, it } from "vitest";
import { fetchPage } from "./fetch-page";

describe("fetchPage", () => {
  it("refuses pages on local and private addresses before connecting", async () => {
    for (const link of ["http://127.0.0.1:9/", "http://localhost:9/", "http://10.0.0.1/p/1", "http://[::1]:9/"]) {
      await expect(fetchPage(new URL(link)), link).rejects.toMatchObject({ reason: "blocked_address" });
    }
  });
});
