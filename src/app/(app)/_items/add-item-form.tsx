"use client";

import { useActionState, useState } from "react";
import { FormField } from "@/components/form-field";
import { PendingLabel } from "@/components/pending-label";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { addItem, type AddItemState, type ItemPreview } from "./actions";
import { ProductImage } from "./product-image";

type Intent = "preview" | "add" | "cancel";

export function AddItemForm() {
  const [state, formAction, pending] = useActionState<AddItemState, FormData>(addItem, { status: "idle" });
  const [intent, setIntent] = useState<Intent>("preview");
  const busy = (button: Intent) => pending && intent === button;

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <FormField
          id="product-url"
          name="url"
          type="text"
          inputMode="url"
          label="Product link"
          placeholder="https://"
          autoComplete="off"
          spellCheck={false}
          required
          defaultValue={state.status === "idle" ? undefined : state.url}
          error={state.status === "error" && state.url ? state.error : undefined}
        />
        <Button
          type="submit"
          name="intent"
          value="preview"
          variant={state.status === "preview" ? "outline" : "default"}
          disabled={pending}
          onClick={() => setIntent("preview")}
          className="sm:mt-[22px] sm:w-32"
        >
          {busy("preview") ? "Looking it up…" : "Look up"}
        </Button>
      </div>

      {state.status === "error" && !state.url ? <Alert variant="destructive">{state.error}</Alert> : null}
      {state.status === "idle" && state.added ? (
        <Alert variant="success">
          Added <span className="font-medium">{state.added}</span> to your list.
        </Alert>
      ) : null}

      {state.status === "preview" ? (
        <div className="grid gap-4 rounded-lg border bg-muted/40 p-4">
          <PreviewDetails preview={state.preview} />
          <input type="hidden" name="productId" value={state.preview.productId} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="intent"
              value="add"
              formNoValidate
              disabled={pending}
              onClick={() => setIntent("add")}
            >
              <PendingLabel pending={busy("add")} idle="Add to my items" busy="Adding…" />
            </Button>
            <Button
              type="submit"
              name="intent"
              value="cancel"
              variant="outline"
              formNoValidate
              disabled={pending}
              onClick={() => setIntent("cancel")}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

function PreviewDetails({ preview }: { preview: ItemPreview }) {
  return (
    <section aria-label="Product found" className="flex gap-4">
      <ProductImage src={preview.imageUrl} className="size-20" />
      <div className="grid min-w-0 content-start gap-1">
        <p className="line-clamp-3 text-sm font-medium text-pretty">{preview.title}</p>
        <p className="text-sm text-muted-foreground">
          {preview.store}
          {preview.availability === "out_of_stock" ? " · Out of stock" : null}
        </p>
        <p className="text-lg font-semibold tabular-nums">{formatPrice(preview.priceCents, preview.currency)}</p>
      </div>
    </section>
  );
}
