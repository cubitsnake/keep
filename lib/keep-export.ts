import { visibleTo } from '@/lib/keep-visibility';
import type { Prisma } from '@/prisma/client/client';

const hasUrl = { url: { startsWith: 'http' } } satisfies Prisma.KeepWhereInput;

export function ownKeeps(userId: string) {
  return { AND: [hasUrl, { userId }] } satisfies Prisma.KeepWhereInput;
}

// Other people's bookmarks that this person put a hashtag on, and can still see.
export function taggedKeeps(userId: string) {
  return {
    AND: [hasUrl, visibleTo(userId), { NOT: { userId } }, { tags: { some: { userId } } }],
  } satisfies Prisma.KeepWhereInput;
}
