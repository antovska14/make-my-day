"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { InvalidLinkCard } from "@/components/invalid-link-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/password-rules";
import { INVALID_RESET_LINK } from "./copy";

type ResetState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "invalid-link" }
  | { status: "error"; passwordError?: string; confirmError?: string; formError?: string };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<ResetState, FormData>(
    async (_previous, formData) => {
      const newPassword = String(formData.get("password") ?? "");
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return { status: "error", passwordError: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
      }
      if (newPassword !== formData.get("confirmPassword")) {
        return { status: "error", confirmError: "The passwords don't match." };
      }

      const { error } = await authClient.resetPassword({ newPassword, token });
      if (!error) return { status: "done" };
      if (error.code === "INVALID_TOKEN") return { status: "invalid-link" };
      return { status: "error", formError: "Your password couldn't be changed. Try again." };
    },
    { status: "idle" },
  );

  if (state.status === "invalid-link") {
    return <InvalidLinkCard description={INVALID_RESET_LINK} />;
  }

  if (state.status === "done") {
    return (
      <Card>
        <CardHeader>
          <CardTitle as="h1">Password changed</CardTitle>
          <CardDescription>Log in with your new password.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">Go to log in</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const errors = state.status === "error" ? state : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Choose a new password</CardTitle>
        <CardDescription>You&apos;ll be logged out on your other devices.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4">
          {errors?.formError ? <Alert variant="destructive">{errors.formError}</Alert> : null}
          <FormField
            id="password"
            name="password"
            type="password"
            label="New password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            error={errors?.passwordError}
          />
          <FormField
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            label="Repeat new password"
            autoComplete="new-password"
            required
            error={errors?.confirmError}
          />
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {pending ? "Saving…" : "Save new password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
