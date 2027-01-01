import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import KeepNewDialog from '@/components/app/keep-new-dialog';
import { sharedUrl, signInPath } from '@/lib/keep-new';

export default async function NewKeepModal({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const url = await sharedUrl(searchParams);
  const session = await auth();
  if (!session) redirect(signInPath(url));

  return <KeepNewDialog initialUrl={url} />;
}
