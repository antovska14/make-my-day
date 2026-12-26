"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { appUrl } from "@/lib/app-url";
import { createInvite, emailHasAccount, normalizeEmail, revokeInvite } from "@/lib/invites";
import { findMember } from "@/lib/members";
import { createPasswordResetToken } from "@/lib/password-reset";
import { requireAdmin } from "@/lib/session";

export type InviteMemberState =
  | { status: "idle" }
  | { status: "error"; email: string; error: string }
  | { status: "created"; email: string; link: string };

const emailSchema = z.email({ error: "Enter a valid email address." });

export async function inviteMember(_previous: InviteMemberState, formData: FormData): Promise<InviteMemberState> {
  const admin = await requireAdmin();
  const email = normalizeEmail(String(formData.get("email") ?? ""));

  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    return { status: "error", email, error: parsed.error.issues[0].message };
  }
  if (await emailHasAccount(email)) {
    return { status: "error", email, error: "That email already has an account." };
  }

  const { token } = await createInvite({ email, role: "user", invitedById: admin.id });
  refresh();
  return { status: "created", email, link: appUrl(`/invite/${token}`) };
}

export async function cancelInvite(formData: FormData): Promise<void> {
  await requireAdmin();
  const inviteId = String(formData.get("inviteId") ?? "");
  if (inviteId) await revokeInvite(inviteId);
  refresh();
}

export type ResetLinkState = { status: "idle" } | { status: "error"; error: string } | { status: "created"; link: string };

export async function createResetLink(_previous: ResetLinkState, formData: FormData): Promise<ResetLinkState> {
  const admin = await requireAdmin();
  const member = await findMember(String(formData.get("userId") ?? ""));
  if (!member || member.id === admin.id) {
    return { status: "error", error: "This member can't get a reset link." };
  }

  const { token } = await createPasswordResetToken(member.id);
  return { status: "created", link: appUrl(`/reset-password?token=${token}`) };
}
