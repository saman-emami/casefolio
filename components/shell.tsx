import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppSidebar } from "./app-sidebar";
import { SiteHeader } from "./site-header";
import { SidebarInset, SidebarProvider } from "./ui/sidebar";

export async function Shell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    const path = (await headers()).get("x-pathname") || "/dashboard";
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        variant="inset"
        orgName={session.org.name}
        user={{
          name: session.user.name,
          email: session.user.email,
          title: session.user.title,
        }}
      />
      <SidebarInset>
        <SiteHeader />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-w-0 flex-col px-4 py-4 md:py-6 lg:px-6">
              <div className="@container/main mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 md:gap-6">{children}</div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
