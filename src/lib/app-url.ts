export function appUrl(path: string): string {
  const base = process.env.BETTER_AUTH_URL;
  if (!base) {
    throw new Error("BETTER_AUTH_URL is not set");
  }
  return new URL(path, base).toString();
}
