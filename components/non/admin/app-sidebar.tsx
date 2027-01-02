"use client"

import Link from 'next/link'
import * as React from "react"
import {
  BookmarkIcon,
  FlagIcon,
  LayoutDashboardIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain } from "@/components/non/admin/nav-main"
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
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/admin" />}>
              <span className="size-4 shrink-0 bg-current mask-[url(/keep.svg)] mask-contain mask-center mask-no-repeat" />
              <span className="text-base font-semibold">Administrator</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={[
            { title: "Dashboard", url: "/admin", icon: LayoutDashboardIcon },
            { title: "Users", url: "/admin/users", icon: UsersIcon },
            { title: "Bookmarks", url: "/admin/keeps", icon: BookmarkIcon },
            { title: "Reports", url: "/admin/reports", icon: FlagIcon, badge: openReports },
          ]}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
