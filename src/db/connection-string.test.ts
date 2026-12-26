import { describe, expect, it } from "vitest";
import { databaseConnectionString } from "./connection-string";

describe("databaseConnectionString", () => {
  it("asks for full certificate checks when the URL says sslmode=require", () => {
    expect(
      databaseConnectionString("postgresql://app:s%40cret@ep-1.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"),
    ).toBe("postgresql://app:s%40cret@ep-1.eu-central-1.aws.neon.tech/neondb?sslmode=verify-full&channel_binding=require");
  });

  it("leaves other URLs as they are", () => {
    expect(databaseConnectionString("postgres://postgres:postgres@127.0.0.1:54322/postgres")).toBe(
      "postgres://postgres:postgres@127.0.0.1:54322/postgres",
    );
  });
});
