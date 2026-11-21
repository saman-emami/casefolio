"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Overview", n: "01" },
  { href: "/forms", label: "Forms", n: "02" },
  { href: "/cases", label: "Cases", n: "03" },
  { href: "/records", label: "Records", n: "04" },
  { href: "/agreements", label: "Agreements", n: "05" },
  { href: "/network", label: "Network", n: "06" },
];

export function DeskNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3 md:pb-0">
      {links.map((link) => {
        const active =
          link.href === "/dashboard"
            ? path === link.href
            : path === link.href || path.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-baseline gap-3 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
              active ? "bg-white/10 text-[#f6f1e8]" : "text-[#cfc6b8] hover:bg-white/5 hover:text-[#f6f1e8]"
            }`}
          >
            <span className={`w-6 font-mono text-[10px] ${active ? "text-[#e7a097]" : "text-[#8d8478]"}`}>
              {link.n}
            </span>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
