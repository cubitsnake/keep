import { redirect } from 'next/navigation';

import { auth } from "@/auth";
import { prisma } from '@/prisma';
import SettingsProfileForm from '@/components/app/settings-profile-form';

export default async function SettingsProfile() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const user = await prisma.user.findUnique({
    select: { nick: true, email: true, bio: true, url: true, photo: true, image: true },
    where: { id: session.user.id },
  });
  if (!user) redirect('/');

  return (
    <div>
      <div className="border-b pb-3 mb-5">
        <h2 className="text-2xl">Profile</h2>
        <div className="text-sm/5 text-muted-foreground/50">
          Update how you appear to other people on KEEP.
        </div>
      </div>
      <div className="mt-5 mb-8">
        <SettingsProfileForm
          email={user.email}
          providerImage={user.image ?? ''}
          values={{
            nick: user.nick ?? '',
            bio: user.bio ?? '',
            url: user.url ?? '',
            photo: user.photo ?? '',
          }}
        />
      </div>
    </div>
  );
}
