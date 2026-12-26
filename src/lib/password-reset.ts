import { randomBytes } from "node:crypto";
import { auth } from "@/lib/auth";

export const RESET_LINK_TTL_HOURS = 24;

/**
 * Creates a token in the format Better Auth's own `/reset-password` endpoint
 * accepts, so the reset page can use the standard client call. The admin shares
 * the link with the person directly.
 */
export async function createPasswordResetToken(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const context = await auth.$context;
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_LINK_TTL_HOURS * 60 * 60 * 1000);

  await context.internalAdapter.createVerificationValue({
    identifier: `reset-password:${token}`,
    value: userId,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function isPasswordResetTokenValid(token: string): Promise<boolean> {
  const context = await auth.$context;
  const verification = await context.internalAdapter.findVerificationValue(`reset-password:${token}`);
  return Boolean(verification && verification.expiresAt > new Date());
}
