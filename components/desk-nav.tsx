"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, FileText, FolderOpen, Handshake, LayoutDashboard, Waypoints } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/cases", label: "Cases", icon: FolderOpen },
  { href: "/records", label: "Records", icon: Archive },
  { href: "/agreements", label: "Agreements", icon: Handshake },
  { href: "/network", label: "Network", icon: Waypoints },
];

export function DeskNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-1 px-3 pb-3 md:flex-col md:flex-nowrap md:px-3 md:pb-0">
      {links.map((link) => {
        const active =
          link.href === "/dashboard"
            ? path === link.href
            : path === link.href || path.startsWith(`${link.href}/`);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm whitespace-nowrap transition-colors duration-150 ${
              active ? "bg-foreground/8 text-foreground" : "text-muted-foreground fine-hover"
            }`}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.75} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
