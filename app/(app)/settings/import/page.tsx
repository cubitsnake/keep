import { redirect } from 'next/navigation';

import { auth } from "@/auth";
import SettingsImport from '@/components/app/settings-import';

export default async function SettingsImportPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  return (
    <div>
      <div className="border-b pb-3 mb-5">
        <h2 className="text-2xl">Import</h2>
        <div className="text-sm/5 text-muted-foreground/50">Bring your bookmarks into KEEP.</div>
      </div>
      <div className="mt-5 mb-8">
        <SettingsImport />
      </div>
    </div>
  );
}
