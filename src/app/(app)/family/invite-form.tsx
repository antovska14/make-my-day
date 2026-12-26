"use client";

import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { PendingLabel } from "@/components/pending-label";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { inviteMember, type InviteMemberState } from "./actions";
import { CopyLink } from "./copy-link";

export function InviteForm({ inviteTtlDays }: { inviteTtlDays: number }) {
  const [state, formAction, pending] = useActionState<InviteMemberState, FormData>(inviteMember, {
    status: "idle",
  });

  return (
    <div className="grid gap-4">
      <form action={formAction} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <FormField
          id="invite-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="off"
          required
          defaultValue={state.status === "error" ? state.email : undefined}
          error={state.status === "error" ? state.error : undefined}
        />
        <Button type="submit" disabled={pending} className="sm:mt-[22px]">
          <PendingLabel pending={pending} idle="Create invite link" busy="Creating…" />
        </Button>
      </form>
      {state.status === "created" ? (
        <Alert variant="success" className="grid gap-3">
          <p>
            Invite link for <span className="font-medium">{state.email}</span>. Send it to them yourself, for
            example on Viber. It works once and expires in {inviteTtlDays} days.
          </p>
          <CopyLink link={state.link} label={`Invite link for ${state.email}`} />
        </Alert>
      ) : null}
    </div>
  );
}
