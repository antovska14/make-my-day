import { formatDateTime, formatPrice } from "@/lib/format";
import type { TrackedItem } from "@/lib/items";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";
import { RemoveItemButton } from "./remove-item-button";

export function ItemList({ items }: { items: TrackedItem[] }) {
  if (items.length === 0) {
    return (
      <section
        aria-labelledby="empty-items-title"
        className="grid justify-items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-12 text-center"
      >
        <h2 id="empty-items-title" className="text-base font-medium">
          No items yet
        </h2>
        <p className="max-w-sm text-sm text-pretty text-muted-foreground">
          Paste a link to a product page above. You&apos;ll see its name and price before you add it.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="items-title" className="grid gap-3">
      <h2 id="items-title" className="text-sm font-medium text-muted-foreground">
        {items.length === 1 ? "1 item" : `${items.length} items`}
      </h2>
      <ul className="divide-y rounded-xl border bg-card">
        {items.map((item) => (
          <li key={item.id} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_1fr_auto]">
            <ProductImage src={item.imageUrl} className="size-16" />
            <div className="grid min-w-0 content-start gap-1">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="line-clamp-2 text-sm font-medium text-pretty underline-offset-4 hover:underline"
              >
                {item.title}
              </a>
              <p className="text-sm text-muted-foreground">
                {item.store}
                {item.availability === "out_of_stock" ? " · Out of stock" : null}
              </p>
              <p className="text-xs text-muted-foreground">Checked {formatDateTime(item.checkedAt)}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:grid sm:content-start sm:justify-items-end sm:gap-2">
              <div className="grid gap-0.5 sm:justify-items-end">
                <p className="font-semibold tabular-nums">{formatPrice(item.priceCents, item.currency)}</p>
                <PriceSinceAdded item={item} />
              </div>
              <RemoveItemButton itemId={item.id} title={item.title} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PriceSinceAdded({ item }: { item: TrackedItem }) {
  const difference = item.priceCents - item.priceAtAddCents;
  if (difference === 0) {
    return <p className="text-xs text-muted-foreground">Same as when added</p>;
  }

  return (
    <p className={cn("text-xs font-medium tabular-nums", difference < 0 ? "text-success" : "text-destructive")}>
      {difference < 0 ? "Down" : "Up"} {formatPrice(Math.abs(difference), item.currency)} since added
    </p>
  );
}
