import { prisma } from '@/prisma';

// Finds the hashtags by name, and adds the missing ones. Hashtags are shared
// between people and never deleted, so the IDs stay valid.
export async function tagIdsFor(names: string[]) {
  if (!names.length) return [];
  await prisma.tag.createMany({
    data: names.map((name) => ({ name })),
    skipDuplicates: true,
  });
  const tags = await prisma.tag.findMany({ select: { id: true }, where: { name: { in: names } } });
  return tags.map(({ id }) => id);
}

// Replaces the hashtags that one person put on a bookmark, and nobody else's.
// Only the author's may be public: reading relies on that, so callers check it.
export async function replaceTags({ keepId, userId, names, isPublic }: {
  keepId: number;
  userId: string;
  names: string[];
  isPublic: boolean;
}) {
  const tagIds = await tagIdsFor(names);
  await prisma.$transaction([
    prisma.keepTag.deleteMany({ where: { keepId, userId, tagId: { notIn: tagIds } } }),
    prisma.keepTag.updateMany({ where: { keepId, userId }, data: { isPublic } }),
    prisma.keepTag.createMany({
      data: tagIds.map((tagId) => ({ keepId, userId, tagId, isPublic })),
      skipDuplicates: true,
    }),
  ]);
}
