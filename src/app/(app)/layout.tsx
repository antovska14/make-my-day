import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { signOut } from "./actions";
import { NavLink } from "./nav-link";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            Make My Day
          </Link>
          <Suspense fallback={<div className="h-8 w-32" />}>
            <UserNav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}

async function UserNav() {
  const user = await requireUser();

  return (
    <nav aria-label="Account" className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">{user.name}</span>
      {user.isAdmin ? <NavLink href="/family">Family</NavLink> : null}
      <form action={signOut}>
        <Button type="submit" variant="outline" size="sm">
          Log out
        </Button>
      </form>
    </nav>
  );
}
