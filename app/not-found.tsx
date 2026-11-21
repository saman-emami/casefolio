import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { MarketingHeader } from "@/components/marketing";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-6">
        <h1 className="text-4xl md:text-5xl">This page is not in the file.</h1>
        <Link href="/" className={cn(buttonVariants(), "mt-8 h-10 w-fit rounded-full px-4")}>
          Back to the start
        </Link>
      </main>
    </div>
  );
}
