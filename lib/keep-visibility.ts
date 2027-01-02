import type { Prisma } from '@/prisma/client/client';

// The one rule for who sees a bookmark: everyone when it is public and no admin has
// hidden it, and otherwise only its author. Every query that shows bookmarks or acts on one goes through this.
// It uses OR, so next to another OR it has to go inside AND.
export function visibleTo(viewerId?: string | null) {
  return {
    OR: [
      { isPublic: true, hiddenAt: null },
      ...(viewerId ? [{ userId: viewerId }] : []),
    ],
  } satisfies Prisma.KeepWhereInput;
}

// Which hashtags on a visible bookmark someone sees: the author's public ones, and
// their own. Only an author's hashtag is ever saved as public.
export function tagsVisibleTo(viewerId?: string | null) {
  return {
    OR: [
      { isPublic: true },
      ...(viewerId ? [{ userId: viewerId }] : []),
    ],
  } satisfies Prisma.KeepTagWhereInput;
}
