import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-sm justify-items-center gap-2 text-center">
        <p className="text-sm font-medium text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
        <p className="text-sm text-pretty text-muted-foreground">Check the link, or go back to your items.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/">Go to my items</Link>
        </Button>
      </div>
    </div>
  );
}
