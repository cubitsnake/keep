import { redirect } from 'next/navigation';

import { auth } from "@/auth";
import { prisma } from '@/prisma';
import SettingsDeleteAccount from '@/components/app/settings-delete-account';
import SettingsUsernameForm from '@/components/app/settings-username-form';

export default async function SettingsAccount() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const user = await prisma.user.findUnique({
    select: { username: true },
    where: { id: session.user.id },
  });
  if (!user) redirect('/');

  return (
    <div>
      <div className="border-b pb-3 mb-5">
        <h2 className="text-2xl">Account</h2>
        <div className="text-sm/5 text-muted-foreground/50">
          Choose the username for your public profile.
        </div>
      </div>
      <div className="mt-5 mb-8">
        <SettingsUsernameForm username={user.username ?? ''} />
      </div>

      <div className="border-b mb-5 pb-3 mt-8">
        <h2 className="text-2xl text-red-500">Delete account</h2>
        <div className="text-sm/5 text-muted-foreground/50">
          Deleting your account is permanent and can&apos;t be undone.
        </div>
      </div>
      <div className="mt-5 mb-8">
        <SettingsDeleteAccount />
      </div>
    </div>
  );
}
