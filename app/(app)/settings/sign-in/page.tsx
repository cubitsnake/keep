import { redirect } from 'next/navigation';
import { LucideCircleAlert, LucideCircleCheck, LucideLink, LucideRefreshCw } from 'lucide-react';

import { auth } from "@/auth";
import SettingsDisconnect from '@/components/app/settings-disconnect';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SIGN_IN_STATUS, SOCIAL_PROVIDERS, isSignInStatus } from '@/lib/sign-in-methods';
import { prisma } from '@/prisma';
import { connectProvider, syncGoogleEmail } from './actions';

const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export default async function SettingsSignIn(props: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const user = await prisma.user.findUnique({
    select: { email: true, accounts: { select: { provider: true, createdAt: true } } },
    where: { id: session.user.id },
  });
  if (!user) redirect('/');

  const { status } = await props.searchParams;
  const result = isSignInStatus(status) ? SIGN_IN_STATUS[status] : null;
  const current = <Badge variant="secondary">This session</Badge>;

  return (
    <div>
      <div className="border-b pb-3 mb-5">
        <h2 className="text-2xl">Sign-in methods</h2>
        <div className="text-sm/5 text-muted-foreground/50">
          Choose how you sign in to KEEP.
        </div>
      </div>
      <div className="mt-5 mb-8 sm:w-2/3 space-y-6">
        {result && (
          <Alert variant={result.ok ? 'default' : 'destructive'}>
            {result.ok ? <LucideCircleCheck /> : <LucideCircleAlert />}
            <AlertDescription>{result.text}</AlertDescription>
          </Alert>
        )}

        <ul className="divide-y rounded-md border">
          <li className="p-4 space-y-1">
            <div className="flex items-center gap-2 font-medium">
              Email code {session.provider === 'nodemailer' && current}
            </div>
            <p className="text-sm text-muted-foreground break-words">
              We send a code to {user.email}. This method is always available.
            </p>
          </li>
          {SOCIAL_PROVIDERS.map(({ id, name }) => {
            const account = user.accounts.find(({ provider }) => provider === id);
            return (
              <li key={id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    {name} {session.provider === id && current}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {account ? `Connected on ${date.format(account.createdAt)}` : 'Not connected'}
                  </p>
                </div>
                {account ? (
                  <SettingsDisconnect provider={id} name={name} email={user.email} />
                ) : (
                  <form action={connectProvider.bind(null, id)}>
                    <Button type="submit" variant="outline" size="sm"><LucideLink /> Connect</Button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>

        {user.accounts.some(({ provider }) => provider === 'google') && (
          <div className="space-y-3">
            <h3 className="font-medium">Changed your Gmail address?</h3>
            <p className="text-sm text-muted-foreground">
              Confirm your Google account, and we&apos;ll replace {user.email} with its current address.
            </p>
            <form action={syncGoogleEmail}>
              <Button type="submit" variant="outline" size="sm"><LucideRefreshCw /> Update email from Google</Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
