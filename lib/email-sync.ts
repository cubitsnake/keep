import { prisma } from '@/prisma';
import { normalizeEmail } from '@/lib/email-otp';
import type { SignInStatus } from '@/lib/sign-in-methods';

// Set while someone is at Google to confirm their current address.
export const EMAIL_SYNC_COOKIE = 'keep.email-sync';

type Result = { status: SignInStatus; changed?: { from: string; to: string } };

// Google keeps the same account ID when a Gmail address is renamed. The email
// is only replaced by what Google reports for an account that this user has
// already connected.
export async function updateEmailFromGoogle({ userId, providerAccountId, profile }: {
  userId: string;
  providerAccountId: string;
  profile?: { email?: string | null; email_verified?: boolean | null };
}): Promise<Result> {
  const account = await prisma.account.findUnique({
    select: { userId: true, user: { select: { email: true } } },
    where: { provider_providerAccountId: { provider: 'google', providerAccountId } },
  });
  if (account?.userId !== userId) return { status: 'wrong-account' };
  if (!profile?.email || profile.email_verified !== true) return { status: 'email-unverified' };

  const from = account.user.email;
  const to = normalizeEmail(profile.email);
  if (from === to) return { status: 'email-unchanged' };

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { email: to, emailVerified: new Date() },
    });
  } catch (error) {
    // P2002 is Prisma's unique violation.
    if ((error as { code?: string }).code === 'P2002') return { status: 'email-taken' };
    throw error;
  }
  return { status: 'email-updated', changed: { from, to } };
}
