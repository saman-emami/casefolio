import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { logout } from "@/lib/actions";
import { getSession } from "@/lib/session";
import { DeskNav } from "./desk-nav";
import { SubmitButton } from "./submit-button";

export async function Shell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    const path = (await headers()).get("x-pathname") || "/dashboard";
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_1fr]">
      <aside className="no-print bg-[#221f1b] text-[#f6f1e8] md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-end justify-between px-5 pt-5 pb-4 md:block">
          <Link href="/" className="font-serif text-[1.7rem] leading-none italic">
            Casefolio
          </Link>
          <p className="mt-2 max-w-44 text-xs leading-snug text-[#cfc6b8]">{session.org.name}</p>
        </div>
        <DeskNav />
        <div className="mt-4 border-t border-white/10 px-5 py-4 md:mt-auto">
          <p className="text-sm">{session.user.name}</p>
          <p className="text-xs text-[#cfc6b8]">
            {session.user.title}
            {session.user.nationalId ? " · Identity checked" : ""}
          </p>
          <form action={logout} className="mt-3">
            <SubmitButton
              variant="ghost"
              className="h-8 px-0 whitespace-nowrap text-[#cfc6b8] hover:bg-transparent hover:text-white"
            >
              Sign out
            </SubmitButton>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
