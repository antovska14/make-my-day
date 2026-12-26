import { cn } from "@/lib/utils";

/** A button label that swaps to `busy` while pending, keeping the width of the longer one so nothing beside it moves. */
export function PendingLabel({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <span className="grid justify-items-center">
      <span className={cn("col-start-1 row-start-1", pending && "invisible")}>{idle}</span>
      <span className={cn("col-start-1 row-start-1", !pending && "invisible")}>{busy}</span>
    </span>
  );
}
