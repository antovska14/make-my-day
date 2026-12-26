import { randomInt, randomUUID } from "node:crypto";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invite } from "@/db/schema";
import { createInvite, hashInviteToken, type InviteRole } from "@/lib/invites";
import { STORE_URL } from "./ports";

export const PASSWORD = "family-test-password-1";
export const NEW_PASSWORD = "family-test-password-2";

/**
 * Login attempts are rate limited per client IP, so each test gets its own
 * address through x-forwarded-for, which Better Auth reads.
 */
function randomClientIp(): string {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
}

export const test = base.extend<{ newMemberPage: () => Promise<Page> }>({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": randomClientIp() });
  },
  /** A page in a separate browser, as if another family member opened the app on their own phone. */
  newMemberPage: async ({ browser }, provide) => {
    const contexts: BrowserContext[] = [];
    await provide(async () => {
      const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomClientIp() } });
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect };

export function uniqueEmail(name: string): string {
  return `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@example.test`;
}

export async function createInviteLink(email: string, role: InviteRole): Promise<string> {
  const { token } = await createInvite({ email, role, invitedById: null });
  return `/invite/${token}`;
}

export async function expireInvite(link: string): Promise<void> {
  const token = link.split("/").pop() ?? "";
  await db
    .update(invite)
    .set({ expiresAt: new Date(Date.now() - 60_000) })
    .where(eq(invite.tokenHash, hashInviteToken(token)));
}

export async function acceptInvite(page: Page, link: string, name: string, password = PASSWORD): Promise<void> {
  await page.goto(link);
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "My items" })).toBeVisible();
}

export async function signUp(page: Page, name: string, role: InviteRole): Promise<{ email: string }> {
  const email = uniqueEmail(name);
  await acceptInvite(page, await createInviteLink(email, role), name);
  return { email };
}

export async function logIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function logOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
}

export function storeLink(path: string): string {
  return `${STORE_URL}${path}`;
}

export async function lookUp(page: Page, link: string): Promise<void> {
  await page.getByLabel("Product link").fill(link);
  await page.getByRole("button", { name: "Look up" }).click();
}

export async function addProduct(page: Page, link: string, title: string): Promise<void> {
  await lookUp(page, link);
  await expect(page.getByRole("region", { name: "Product found" })).toContainText(title);
  await page.getByRole("button", { name: "Add to my items" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Added ${title} to your list.` })).toBeVisible();
}
