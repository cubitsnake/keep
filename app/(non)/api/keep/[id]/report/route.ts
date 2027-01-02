import { NextResponse } from 'next/server';
import { auth } from "@/auth";
import { parseKeepId } from '@/lib/keep-id';
import { visibleTo } from '@/lib/keep-visibility';
import { reportSchema } from '@/lib/report-schema';
import { prisma } from '@/prisma';

type Props = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: 'Bookmark not found.' }, { status: 404 });
}

export async function POST(request: Request, { params }: Props) {
  const session = await auth();
  const reporterId = session?.user?.id;
  if (!reporterId) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }

  const keepId = parseKeepId((await params).id);
  if (keepId === null) return notFound();

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid report.' }, { status: 400 });
  }
  const { reason, detail } = parsed.data;

  try {
    const keep = await prisma.keep.findUnique({
      select: { userId: true, title: true, description: true, url: true, image: true },
      where: { id: keepId, ...visibleTo(reporterId) },
    });
    if (!keep) return notFound();
    if (keep.userId === reporterId) {
      return NextResponse.json({ error: 'You can\'t report your own bookmark.' }, { status: 403 });
    }

    await prisma.report.create({
      data: {
        keepId,
        reporterId,
        reason,
        detail: detail || null,
        keepTitle: keep.title,
        keepDescription: keep.description,
        keepUrl: keep.url,
        keepImage: keep.image,
      },
    });

    return NextResponse.json({ message: 'Thanks for your report.' }, { status: 201 });
  } catch (error) {
    const { code } = error as { code?: string };
    // P2002 is Prisma's unique violation: one report per person and bookmark.
    if (code === 'P2002') {
      return NextResponse.json({ error: 'You already reported this bookmark.' }, { status: 409 });
    }
    // P2003 is Prisma's foreign key violation: deleted since the lookup.
    if (code === 'P2003') return notFound();
    console.error(error);
    return NextResponse.json({ error: 'Unable to send your report.' }, { status: 500 });
  }
}
