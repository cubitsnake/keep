"use server"

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { auth, signIn } from '@/auth';
import { EMAIL_SYNC_COOKIE } from '@/lib/email-sync';
import { SIGN_IN_METHODS_PATH, isSocialProvider, signInStatusPath } from '@/lib/sign-in-methods';
import { prisma } from '@/prisma';

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/signin');
  return session.user.id;
}

// Auth.js connects the account to the current user when someone signs in with
// a new provider while signed in.
export async function connectProvider(provider: string) {
  const userId = await requireUserId();
  if (!isSocialProvider(provider)) redirect(signInStatusPath('failed'));
  const connected = await prisma.account.count({ where: { userId, provider } });
  if (connected > 0) redirect(SIGN_IN_METHODS_PATH);

  (await cookies()).delete(EMAIL_SYNC_COOKIE);
  await signIn(provider, { redirectTo: signInStatusPath('connected') }, { prompt: 'select_account' });
}

// Email codes always work, so no one is left without a way to sign in.
export async function disconnectProvider(provider: string) {
  const userId = await requireUserId();
  if (!isSocialProvider(provider)) return { ok: false };
  await prisma.account.deleteMany({ where: { userId, provider } });
  revalidatePath(SIGN_IN_METHODS_PATH);
  return { ok: true };
}

// The Auth.js `signIn` callback finishes this when Google sends the user back.
export async function syncGoogleEmail() {
  const userId = await requireUserId();
  const account = await prisma.account.findFirst({
    select: { providerAccountId: true },
    where: { userId, provider: 'google' },
  });
  if (!account) redirect(signInStatusPath('wrong-account'));

  (await cookies()).set(EMAIL_SYNC_COOKIE, '1', {
    httpOnly: true,
    maxAge: 10 * 60,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  await signIn('google', { redirectTo: SIGN_IN_METHODS_PATH }, { login_hint: account.providerAccountId });
}
