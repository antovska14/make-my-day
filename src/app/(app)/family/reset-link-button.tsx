"use client";

import { useActionState } from "react";
import { PendingLabel } from "@/components/pending-label";
import { Button } from "@/components/ui/button";
import { createResetLink, type ResetLinkState } from "./actions";
import { CopyLink } from "./copy-link";

export function ResetLinkButton({ userId, name, ttlHours }: { userId: string; name: string; ttlHours: number }) {
  const [state, formAction, pending] = useActionState<ResetLinkState, FormData>(createResetLink, {
    status: "idle",
  });

  if (state.status === "created") {
    return (
      <div className="grid gap-2 sm:col-span-2">
        <p className="text-sm text-muted-foreground">
          Password reset link for {name}. It works once and expires in {ttlHours} hours.
        </p>
        <CopyLink link={state.link} label={`Password reset link for ${name}`} />
      </div>
    );
  }

  return (
    <form action={formAction} className="grid justify-items-start gap-1 sm:justify-items-end">
      <input type="hidden" name="userId" value={userId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <PendingLabel pending={pending} idle="Password reset link" busy="Creating…" />
      </Button>
      {state.status === "error" ? <p className="text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}
