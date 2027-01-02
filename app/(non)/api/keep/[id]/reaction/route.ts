import { NextResponse } from 'next/server';
import { auth } from "@/auth";
import { parseKeepId } from '@/lib/keep-id';
import { visibleTo } from '@/lib/keep-visibility';
import { reactionSchema } from '@/lib/reaction-schema';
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

  const parsed = reactionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid reaction.' }, { status: 400 });
  }
  const { type } = parsed.data;

  try {
    const keep = await prisma.keep.findUnique({
      select: { userId: true },
      where: { id: keepId, ...visibleTo(userId) },
    });
    if (!keep) return notFound();
    if (keep.userId === userId) {
      return NextResponse.json({ error: 'You can\'t react to your own bookmark.' }, { status: 403 });
    }

    if (type) {
      await prisma.reaction.upsert({
        where: { keepId_userId: { keepId, userId } },
        create: { keepId, userId, type },
        update: { type },
      });
    } else {
      await prisma.reaction.deleteMany({ where: { keepId, userId } });
    }
    const likes = await prisma.reaction.count({ where: { keepId, type: 'LIKE' } });

    return NextResponse.json({ type, likes }, { status: 200 });
  } catch (error) {
    // P2003 is Prisma's foreign key violation: deleted since the lookup.
    if ((error as { code?: string }).code === 'P2003') return notFound();
    console.error(error);
    return NextResponse.json({ error: 'Unable to save your reaction.' }, { status: 500 });
  }
}
