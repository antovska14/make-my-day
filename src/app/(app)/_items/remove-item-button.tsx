"use client";

import { useFormStatus } from "react-dom";
import { PendingLabel } from "@/components/pending-label";
import { Button } from "@/components/ui/button";
import { removeItem } from "./actions";

export function RemoveItemButton({ itemId, title }: { itemId: string; title: string }) {
  return (
    <form action={removeItem}>
      <input type="hidden" name="itemId" value={itemId} />
      <SubmitButton title={title} />
    </form>
  );
}

function SubmitButton({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending} aria-label={`Remove ${title}`}>
      <PendingLabel pending={pending} idle="Remove" busy="Removing…" />
    </Button>
  );
}
