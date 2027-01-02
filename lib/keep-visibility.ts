import type { Prisma } from '@/prisma/client/client';

// The one rule for who sees a bookmark: everyone when it is public, and otherwise
// only its author. Every query that shows bookmarks or acts on one goes through this.
// It uses OR, so next to another OR it has to go inside AND.
export function visibleTo(viewerId?: string | null) {
  return {
    OR: [
      { isPublic: true },
      ...(viewerId ? [{ userId: viewerId }] : []),
    ],
  } satisfies Prisma.KeepWhereInput;
}
