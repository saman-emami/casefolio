"use client";

import { usePathname } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";

const titles: { prefix: string; title: string }[] = [
  { prefix: "/dashboard", title: "Overview" },
  { prefix: "/forms", title: "Forms" },
  { prefix: "/cases", title: "Cases" },
  { prefix: "/records", title: "Records" },
  { prefix: "/agreements", title: "Agreements" },
  { prefix: "/network", title: "Network" },
  { prefix: "/fill", title: "Fill a part" },
];

export function SiteHeader() {
  const path = usePathname();
  const title = titles.find((item) => path === item.prefix || path.startsWith(`${item.prefix}/`))?.title ?? "Casefolio";

  return (
    <header className="flex h-(--header-height) shrink-0 items-stretch border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:overflow-hidden md:rounded-t-xl">
      <div className="flex h-full w-full items-center">
        <SidebarTrigger className="size-(--header-height) shrink-0 rounded-none" />
        <Separator orientation="vertical" className="data-[orientation=vertical]:h-full" />
        <h1 className="px-3 text-base font-medium tracking-normal">{title}</h1>
        <div className="ml-auto pr-4 lg:pr-6">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
