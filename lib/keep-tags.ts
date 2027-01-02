import { prisma } from '@/prisma';

// Finds the hashtags by name, and adds the missing ones. Hashtags are shared
// between people and never deleted, so the IDs stay valid.
export async function tagIdsByName(names: string[]) {
  if (!names.length) return new Map<string, number>();
  await prisma.tag.createMany({
    data: names.map((name) => ({ name })),
    skipDuplicates: true,
  });
  const tags = await prisma.tag.findMany({ where: { name: { in: names } } });
  return new Map(tags.map(({ id, name }) => [name, id]));
}

export async function tagIdsFor(names: string[]) {
  return [...(await tagIdsByName(names)).values()];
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
