"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cancelInvite } from "./actions";

export function CancelInviteButton({ inviteId, email }: { inviteId: string; email: string }) {
  return (
    <form action={cancelInvite}>
      <input type="hidden" name="inviteId" value={inviteId} />
      <SubmitButton email={email} />
    </form>
  );
}

function SubmitButton({ email }: { email: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending} aria-label={`Cancel invite for ${email}`}>
      {pending ? "Cancelling…" : "Cancel invite"}
    </Button>
  );
}
