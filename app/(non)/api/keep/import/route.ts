import { NextResponse } from 'next/server';
import { auth } from "@/auth";
import { ownKeeps } from '@/lib/keep-export';
import { importSchema, urlKey, urlSpellings } from '@/lib/import-schema';
import { tagIdsByName } from '@/lib/keep-tags';
import { MAX_TAGS } from '@/lib/tag';
import { prisma } from '@/prisma';

function unauthenticated() {
  return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
}

// The addresses that the user already has, to tell before importing.
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return unauthenticated();

  try {
    const keeps = await prisma.keep.findMany({ select: { url: true }, where: ownKeeps(userId) });
    return NextResponse.json(
      { urls: keeps.map(({ url }) => url) },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to check your bookmarks.' }, { status: 500 });
  }
}

// Saves one batch. An address that the user already has only gains hashtags, so
// after a failure the same batch can simply be sent again.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return unauthenticated();

  const parsed = importSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid bookmark data.' }, { status: 400 });
  }
  const items = new Map(parsed.data.items.map((item) => [urlKey(item.url), item]));

  try {
    const tagIds = await tagIdsByName([...new Set([...items.values()].flatMap(({ tags }) => tags))]);

    const existing = await prisma.keep.findMany({
      select: { id: true, url: true, tags: { select: { tagId: true }, where: { userId } } },
      where: { userId, url: { in: [...items.values()].flatMap(({ url }) => urlSpellings(url)) } },
      orderBy: { id: 'asc' },
    });
    // With duplicates from before, the oldest one gets the hashtags.
    const saved = new Map<string, { id: number; tagIds: number[] }>();
    for (const { id, url, tags } of existing) {
      const key = urlKey(url!);
      if (!saved.has(key)) saved.set(key, { id, tagIds: tags.map(({ tagId }) => tagId) });
    }
    const merged = saved.size;

    const now = new Date();
    const created = await prisma.keep.createManyAndReturn({
      select: { id: true, url: true },
      data: [...items].filter(([key]) => !saved.has(key)).map(([, { title, description, url, isPublic, createdAt }]) => ({
        userId,
        title,
        description,
        url,
        image: '',
        isPublic,
        createdAt: createdAt && createdAt < now ? createdAt : now,
      })),
    });
    for (const { id, url } of created) saved.set(urlKey(url!), { id, tagIds: [] });

    await prisma.keepTag.createMany({
      data: [...items].flatMap(([key, { tags, isPublic }]) => {
        const keep = saved.get(key)!;
        return tags
          .map((name) => tagIds.get(name)!)
          .filter((tagId) => !keep.tagIds.includes(tagId))
          .slice(0, Math.max(0, MAX_TAGS - keep.tagIds.length))
          // As private as what was chosen for the import, even on a public bookmark:
          // folder names were never meant for others.
          .map((tagId) => ({ keepId: keep.id, userId, tagId, isPublic }));
      }),
      skipDuplicates: true,
    });

    return NextResponse.json({ added: created.length, merged }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to import the bookmarks.' }, { status: 500 });
  }
}
