/**
 * node-postgres treats sslmode=require as verify-full and warns about it on every start, because its next
 * major version weakens that mode. Asking for verify-full keeps the strict check without the warning.
 */
export function databaseConnectionString(url: string): string {
  const parsed = new URL(url);
  if (parsed.searchParams.get("sslmode") === "require") {
    parsed.searchParams.set("sslmode", "verify-full");
  }
  return parsed.toString();
}
