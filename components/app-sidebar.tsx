"use client";

import Link from "next/link";
import {
  ArchiveIcon,
  FileTextIcon,
  FolderOpenIcon,
  HandshakeIcon,
  LayoutDashboardIcon,
  UsersIcon,
  WaypointsIcon,
} from "lucide-react";
import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Mark } from "./mark";

export function AppSidebar({
  orgName,
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  orgName: string;
  user: {
    name: string;
    email: string;
    title: string;
  };
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:p-1.5!">
              <Link href="/dashboard">
                <Mark className="size-5!" />
                <span className="text-base font-semibold">Casefolio</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="px-2 text-xs leading-snug text-muted-foreground">{orgName}</p>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={[
            { title: "Overview", url: "/dashboard", icon: <LayoutDashboardIcon /> },
            { title: "Forms", url: "/forms", icon: <FileTextIcon /> },
            { title: "Cases", url: "/cases", icon: <FolderOpenIcon /> },
            { title: "Records", url: "/records", icon: <ArchiveIcon /> },
            { title: "People", url: "/people", icon: <UsersIcon /> },
          ]}
        />
        <NavDocuments
          items={[
            { name: "Agreements", url: "/agreements", icon: <HandshakeIcon /> },
            { name: "Network", url: "/network", icon: <WaypointsIcon /> },
          ]}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
