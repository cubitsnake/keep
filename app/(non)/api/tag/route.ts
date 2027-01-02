import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/auth";
import { tagsVisibleTo, visibleTo } from '@/lib/keep-visibility';
import { normalizeTag } from '@/lib/tag';
import { prisma } from '@/prisma';

// Suggests hashtags that start with `q`. A hashtag can be private in itself, so
// this only offers names that the user can already see on some bookmark.
export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }

  const q = normalizeTag((request.nextUrl.searchParams.get('q') ?? '').slice(0, 200));
  if (!q) return NextResponse.json({ tags: [] }, { status: 200 });

  try {
    const tags = await prisma.tag.findMany({
      select: { name: true },
      where: {
        name: { startsWith: q },
        keeps: { some: { ...tagsVisibleTo(userId), keep: visibleTo(userId) } },
      },
      orderBy: { name: 'asc' },
      take: 8,
    });
    return NextResponse.json({ tags: tags.map(({ name }) => name) }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to look up hashtags.' }, { status: 500 });
  }
}
