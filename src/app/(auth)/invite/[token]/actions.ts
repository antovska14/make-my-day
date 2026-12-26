"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { claimInvite, findOpenInvite, releaseInvite } from "@/lib/invites";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/password-rules";

const acceptInviteSchema = z
  .object({
    token: z.string().min(1),
    name: z.string().trim().min(1, "Enter your name.").max(80, "Use at most 80 characters."),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });

type FieldName = "name" | "password" | "confirmPassword";

export type AcceptInviteState = {
  name: string;
  fieldErrors?: Partial<Record<FieldName, string>>;
  formError?: string;
} | null;

export async function acceptInvite(_previous: AcceptInviteState, formData: FormData): Promise<AcceptInviteState> {
  const name = String(formData.get("name") ?? "");
  const parsed = acceptInviteSchema.safeParse({
    token: formData.get("token"),
    name: formData.get("name"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      name,
      fieldErrors: {
        name: fieldErrors.name?.[0],
        password: fieldErrors.password?.[0],
        confirmPassword: fieldErrors.confirmPassword?.[0],
      },
    };
  }

  const invite = await findOpenInvite(parsed.data.token);
  if (!invite || !(await claimInvite(invite.id))) {
    return { name, formError: "This invite link doesn't work anymore. Ask for a new invite." };
  }

  try {
    await auth.api.createUser({
      body: { email: invite.email, password: parsed.data.password, name: parsed.data.name, role: invite.role },
    });
  } catch (error) {
    await releaseInvite(invite.id);
    console.error("Creating a user from an invite failed", error);
    return { name, formError: "Your account couldn't be created. Try again." };
  }

  try {
    await auth.api.signInEmail({
      body: { email: invite.email, password: parsed.data.password },
      headers: await headers(),
    });
  } catch (error) {
    console.error("Signing in after accepting an invite failed", error);
    redirect("/login");
  }

  redirect("/");
}
