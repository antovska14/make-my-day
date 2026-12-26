import { Package } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Store photos mostly have white backgrounds, so they sit on white in both color schemes. */
export function ProductImage({ src, className }: { src: string | null; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt="" fill unoptimized sizes="80px" className="object-contain p-1" />
      ) : (
        <Package aria-hidden className="size-6 text-neutral-400" />
      )}
    </div>
  );
}
