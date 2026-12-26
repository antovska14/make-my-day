import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listTrackedItems } from "@/lib/items";
import { requireUser } from "@/lib/session";
import { AddItemForm } from "./_items/add-item-form";
import { ItemList } from "./_items/item-list";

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
      <Card>
        <CardHeader>
          <CardTitle>Add an item</CardTitle>
          <CardDescription>Copy the link of a product page from the store and paste it here.</CardDescription>
        </CardHeader>
        <CardContent>
          <AddItemForm />
        </CardContent>
      </Card>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl border bg-card" aria-busy="true" />}>
        <Items />
      </Suspense>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser();
  return <p className="text-sm text-muted-foreground">Hi {user.name}.</p>;
}

async function Items() {
  const user = await requireUser();
  return <ItemList items={await listTrackedItems(user.id)} />;
}
