import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { invite, user } from "@/db/schema";

export const INVITE_TTL_DAYS = 7;

export type InviteRole = "admin" | "user";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function openInviteConditions() {
  return [isNull(invite.acceptedAt), isNull(invite.revokedAt), gt(invite.expiresAt, sql`now()`)];
}

export async function emailHasAccount(email: string): Promise<boolean> {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, normalizeEmail(email)))
    .limit(1);
  return Boolean(row);
}

/**
 * Creates an invite and returns the raw token for the link. Only the token's
 * hash is stored, so a leaked database can't be used to accept invites.
 * Earlier open invites for the same email are revoked.
 */
export async function createInvite(input: {
  email: string;
  role: InviteRole;
  invitedById: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const email = normalizeEmail(input.email);
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.transaction(async (tx) => {
    await tx
      .update(invite)
      .set({ revokedAt: new Date() })
      .where(and(eq(invite.email, email), ...openInviteConditions()));
    await tx.insert(invite).values({
      id: randomUUID(),
      email,
      role: input.role,
      tokenHash: hashInviteToken(token),
      invitedById: input.invitedById,
      expiresAt,
    });
  });

  return { token, expiresAt };
}

export async function findOpenInvite(token: string) {
  const [row] = await db
    .select({ id: invite.id, email: invite.email, role: invite.role, expiresAt: invite.expiresAt })
    .from(invite)
    .where(and(eq(invite.tokenHash, hashInviteToken(token)), ...openInviteConditions()))
    .limit(1);
  return row ?? null;
}

/** Marks an open invite as accepted. Returns false if it was already used, revoked or expired. */
export async function claimInvite(id: string): Promise<boolean> {
  const claimed = await db
    .update(invite)
    .set({ acceptedAt: new Date() })
    .where(and(eq(invite.id, id), ...openInviteConditions()))
    .returning({ id: invite.id });
  return claimed.length === 1;
}

export async function releaseInvite(id: string): Promise<void> {
  await db.update(invite).set({ acceptedAt: null }).where(eq(invite.id, id));
}

export async function revokeInvite(id: string): Promise<void> {
  await db
    .update(invite)
    .set({ revokedAt: new Date() })
    .where(and(eq(invite.id, id), ...openInviteConditions()));
}

export async function listOpenInvites() {
  return db
    .select({ id: invite.id, email: invite.email, role: invite.role, expiresAt: invite.expiresAt })
    .from(invite)
    .where(and(...openInviteConditions()))
    .orderBy(asc(invite.createdAt));
}
