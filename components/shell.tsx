import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { logout } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { DeskNav } from "./desk-nav";
import { SubmitButton } from "./submit-button";
import { Wordmark } from "./wordmark";

export async function Shell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    const path = (await headers()).get("x-pathname") || "/dashboard";
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="no-print border-b border-border bg-background md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
        <div className="px-4 pt-4 pb-3">
          <Wordmark href="/dashboard" />
          <p className="mt-2 text-xs leading-snug text-muted-foreground">{session.org.name}</p>
        </div>
        <DeskNav />
        <div className="mt-3 border-t border-border px-4 py-4 md:mt-auto">
          <p className="text-sm">{session.user.name}</p>
          <p className="text-xs text-muted-foreground">
            {session.user.title}
            {session.user.nationalId ? " · Identity checked" : ""}
          </p>
          <form action={logout} className="mt-3">
            <SubmitButton
              variant="ghost"
              className="h-8 gap-2 px-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
            >
              <LogOut className="size-3.5" strokeWidth={1.75} />
              Sign out
            </SubmitButton>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
