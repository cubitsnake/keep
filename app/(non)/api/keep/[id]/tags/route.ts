import { NextResponse } from 'next/server';
import { auth } from "@/auth";
import { parseKeepId } from '@/lib/keep-id';
import { replaceTags } from '@/lib/keep-tags';
import { visibleTo } from '@/lib/keep-visibility';
import { saveTagsSchema } from '@/lib/tag';
import { prisma } from '@/prisma';

type Props = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: 'Bookmark not found.' }, { status: 404 });
}

export async function PUT(request: Request, { params }: Props) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }

  const keepId = parseKeepId((await params).id);
  if (keepId === null) return notFound();

  const parsed = saveTagsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid hashtags.' }, { status: 400 });
  }
  const { tags, isPublic } = parsed.data;

  try {
    const keep = await prisma.keep.findUnique({
      select: { userId: true },
      where: { id: keepId, ...visibleTo(userId) },
    });
    if (!keep) return notFound();
    const isAuthor = keep.userId === userId;
    if (!isAuthor && isPublic) {
      return NextResponse.json(
        { error: 'Hashtags on other people\'s bookmarks can\'t be public.' },
        { status: 400 },
      );
    }

    await replaceTags({ keepId, userId, names: tags, isPublic: isAuthor && (isPublic ?? true) });

    return NextResponse.json({ message: 'Hashtags saved.' }, { status: 200 });
  } catch (error) {
    // P2003 is Prisma's foreign key violation: deleted since the lookup.
    if ((error as { code?: string }).code === 'P2003') return notFound();
    console.error(error);
    return NextResponse.json({ error: 'Unable to save the hashtags.' }, { status: 500 });
  }
}
