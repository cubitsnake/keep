import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import KeepNewCard from '@/components/app/keep-new-card';
import { sharedUrl, signInPath } from '@/lib/keep-new';

export const metadata: Metadata = {
  title: 'New bookmark | KEEP',
};

export default async function NewKeepPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const url = await sharedUrl(searchParams);
  const session = await auth();
  if (!session) redirect(signInPath(url));

  return (
    <div className="section">
      <div className="my-5">
        <KeepNewCard initialUrl={url} />
      </div>
    </div>
  );
}
