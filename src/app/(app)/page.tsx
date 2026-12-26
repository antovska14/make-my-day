import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "My items" };

export default function ItemsPage() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">My items</h1>
        <Suspense fallback={<p className="h-5" />}>
          <Greeting />
        </Suspense>
      </div>
      <section
        aria-labelledby="empty-items-title"
        className="grid justify-items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-12 text-center"
      >
        <h2 id="empty-items-title" className="text-base font-medium">
          No items yet
        </h2>
        <p className="max-w-sm text-sm text-pretty text-muted-foreground">
          Soon you&apos;ll paste a product link here, and you&apos;ll get a notification whenever its price
          changes.
        </p>
      </section>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser();
  return <p className="text-sm text-muted-foreground">Hi {user.name}.</p>;
}
