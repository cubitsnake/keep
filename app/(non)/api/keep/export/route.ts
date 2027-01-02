import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/auth";
import { toBookmarkHtml } from '@/lib/bookmark-html';
import { ownKeeps, taggedKeeps } from '@/lib/keep-export';
import { prisma } from '@/prisma';

// `?tagged=0` leaves out other people's bookmarks.
export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }
  const withTagged = request.nextUrl.searchParams.get('tagged') !== '0';

  try {
    const keeps = await prisma.keep.findMany({
      select: {
        title: true,
        url: true,
        description: true,
        createdAt: true,
        isPublic: true,
        // Only this person's. An author's hashtags stay out of other people's files.
        tags: {
          select: { tag: { select: { name: true } } },
          where: { userId },
          orderBy: { tag: { name: 'asc' } },
        },
      },
      where: withTagged ? { OR: [ownKeeps(userId), taggedKeeps(userId)] } : ownKeeps(userId),
      orderBy: { id: 'desc' },
    });

    const html = toBookmarkHtml(keeps.map(({ title, url, description, tags, ...keep }) => ({
      ...keep,
      title: title ?? '',
      url: url ?? '',
      description: description ?? '',
      tags: tags.map(({ tag }) => tag.name),
    })));

    // Streamed, because the host limits the size of a response sent in one piece.
    return new Response(new Blob([html]).stream(), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': 'attachment; filename="keep-bookmarks.html"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to export your bookmarks.' }, { status: 500 });
  }
}
