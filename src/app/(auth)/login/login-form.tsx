"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type LoginState = { error: string; email: string } | null;

export function LoginForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<LoginState, FormData>(async (_previous, formData) => {
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const { error } = await authClient.signIn.email({ email, password });

    if (error) {
      return {
        email,
        error:
          error.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : "That email and password don't match an account.",
      };
    }

    router.replace("/");
    router.refresh();
    return null;
  }, null);

  return (
    <form action={formAction} className="grid gap-4">
      {state?.error ? <Alert variant="destructive">{state.error}</Alert> : null}
      <FormField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        defaultValue={state?.email}
      />
      <FormField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
