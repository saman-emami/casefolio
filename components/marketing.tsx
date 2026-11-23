import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Wordmark />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="/#flow" className="transition-colors duration-150 ease-out fine-bright">
            How a case moves
          </a>
          <a href="/#questions" className="transition-colors duration-150 ease-out fine-bright">
            Questions
          </a>
          <a href="/#network" className="transition-colors duration-150 ease-out fine-bright">
            Network
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "outline" }), "h-8 px-3 transition-colors duration-150")}
          >
            Sign in
          </Link>
          <Link href="/signup" className={cn(buttonVariants(), "h-8 px-3 transition-colors duration-150")}>
            Start a pilot
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Multi-person forms, signed in order, with a seal an office can check later.
          </p>
        </div>
        <FooterColumn
          title="Product"
          links={[
            ["/#flow", "How a case moves"],
            ["/#questions", "The five questions"],
            ["/#network", "Shared records"],
            ["/signup", "Start a pilot"],
          ]}
        />
        <FooterColumn
          title="Pilot"
          links={[
            ["/login", "Sign in"],
            ["/login", "Northbridge University"],
            ["/login", "Harbor Municipal Registry"],
            ["/login", "St. Linden Hospital"],
          ]}
        />
        <FooterColumn
          title="Check"
          links={[
            ["/login", "Open a demo office"],
            ["/signup", "Open an office"],
          ]}
        />
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <ul className="mt-3 space-y-2">
        {links.map(([href, label]) => (
          <li key={label}>
            <Link href={href} className="text-sm text-muted-foreground transition-colors duration-150 fine-bright">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
