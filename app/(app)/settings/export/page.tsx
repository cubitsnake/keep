import { redirect } from 'next/navigation';

import { auth } from "@/auth";
import SettingsExport from '@/components/app/settings-export';
import { ownKeeps, taggedKeeps } from '@/lib/keep-export';
import { prisma } from '@/prisma';

export default async function SettingsExportPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const [own, tagged] = await Promise.all([
    prisma.keep.count({ where: ownKeeps(session.user.id) }),
    prisma.keep.count({ where: taggedKeeps(session.user.id) }),
  ]);

  return (
    <div>
      <div className="border-b pb-3 mb-5">
        <h2 className="text-2xl">Export</h2>
        <div className="text-sm/5 text-muted-foreground/50">Save a copy of your bookmarks.</div>
      </div>
      <div className="mt-5 mb-8">
        <SettingsExport own={own} tagged={tagged} />
      </div>
    </div>
  );
}
