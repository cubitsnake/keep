"use client"

import Link from 'next/link'
import * as React from "react"
import {
  ArrowLeftIcon,
  BookmarkIcon,
  FlagIcon,
  LayoutDashboardIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain } from "@/components/non/admin/nav-main"
import { NavSecondary } from "@/components/non/admin/nav-secondary"
import { NavUser } from "@/components/non/admin/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AppSidebar({
  user,
  openReports,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: React.ComponentProps<typeof NavUser>["user"]
  openReports: number
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:!p-1.5"
              render={<Link href="/admin" />}
            >
              <BookmarkIcon className="h-5 w-5" />
              <span className="text-base font-semibold">KEEP Admin</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={[
            { title: "Dashboard", url: "/admin", icon: LayoutDashboardIcon },
            { title: "Reports", url: "/admin/reports", icon: FlagIcon, badge: openReports },
            { title: "Bookmarks", url: "/admin/keeps", icon: BookmarkIcon },
            { title: "Users", url: "/admin/users", icon: UsersIcon },
          ]}
        />
        <NavSecondary
          className="mt-auto"
          items={[{ title: "Back to KEEP", url: "/", icon: ArrowLeftIcon }]}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
