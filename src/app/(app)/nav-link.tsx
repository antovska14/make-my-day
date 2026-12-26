"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const isCurrent = usePathname() === href;

  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
    >
      <Link href={href} aria-current={isCurrent ? "page" : undefined}>
        {children}
      </Link>
    </Button>
  );
}
