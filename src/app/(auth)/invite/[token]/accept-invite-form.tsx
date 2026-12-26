"use client";

import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/password-rules";
import { acceptInvite, type AcceptInviteState } from "./actions";

export function AcceptInviteForm({ token, email }: { token: string; email: string }) {
  const [state, formAction, pending] = useActionState<AcceptInviteState, FormData>(acceptInvite, null);

  return (
    <form action={formAction} className="grid gap-4">
      {state?.formError ? <Alert variant="destructive">{state.formError}</Alert> : null}
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="username" value={email} autoComplete="username" />
      <FormField
        id="name"
        name="name"
        label="Your name"
        autoComplete="given-name"
        required
        maxLength={80}
        defaultValue={state?.name}
        error={state?.fieldErrors?.name}
      />
      <FormField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD_LENGTH}
        maxLength={MAX_PASSWORD_LENGTH}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={state?.fieldErrors?.password}
      />
      <FormField
        id="confirmPassword"
        name="confirmPassword"
        type="password"
        label="Repeat password"
        autoComplete="new-password"
        required
        error={state?.fieldErrors?.confirmPassword}
      />
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Creating your account…" : "Create account"}
      </Button>
    </form>
  );
}
