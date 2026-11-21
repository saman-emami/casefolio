import Link from "next/link";
import { cn } from "@/lib/utils";
import { Mark } from "./mark";

export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium tracking-[-0.03em] text-foreground",
        className,
      )}
    >
      <Mark className="size-[18px]" />
      Casefolio
    </Link>
  );
}
