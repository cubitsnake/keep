"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HomeIcon } from 'lucide-react'

import ThemeToggle from "@/components/app/theme-toggle"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

const TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/reports": "Reports",
  "/admin/keeps": "Bookmarks",
  "/admin/users": "Users",
}

export function SiteHeader() {
  const title = TITLES[usePathname()] ?? "Admin"

  return (
    <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="text-base font-medium">{title}</h1>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            nativeButton={false}
            render={<Link href="/" aria-label="Back to KEEP" title="Back to KEEP" />}
          >
            <HomeIcon />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
