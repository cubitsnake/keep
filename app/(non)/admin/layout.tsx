import { cookies } from "next/headers"

import { AppSidebar } from "@/components/non/admin/app-sidebar"
import { SiteHeader } from "@/components/non/admin/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireAdmin } from '@/lib/admin';
import { prisma } from '@/prisma';

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdmin();
  const openReports = await prisma.report.count({ where: { status: 'OPEN' } });

  // The sidebar saves this when it is opened or closed.
  const isSidebarOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <SidebarProvider defaultOpen={isSidebarOpen}>
      <AppSidebar
        variant="inset"
        openReports={openReports}
        user={{
          name: admin.nick ?? admin.name ?? 'Admin',
          email: admin.email ?? '',
          avatar: admin.photo ?? '',
        }}
      />
      <SidebarInset className="min-w-0">
        <SiteHeader />
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
