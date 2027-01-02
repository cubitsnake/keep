import { NextResponse } from 'next/server';
import { asAdmin } from '@/lib/admin';
import { parseKeepId } from '@/lib/keep-id';
import { hideKeepSchema } from '@/lib/moderation-schema';
import { prisma } from '@/prisma';

type Props = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: 'Bookmark not found.' }, { status: 404 });
}

// Acting on a bookmark answers everything that was reported about it.
function resolveReports(keepId: number, adminId: string) {
  return prisma.report.updateMany({
    where: { keepId, status: 'OPEN' },
    data: { status: 'RESOLVED', handledById: adminId, handledAt: new Date() },
  });
}

// Hides a bookmark from everyone but its author, or shows it again.
export async function PUT(request: Request, { params }: Props) {
  return asAdmin(async (adminId) => {
    const id = parseKeepId((await params).id);
    if (id === null) return notFound();

    const parsed = hideKeepSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    const { hidden } = parsed.data;

    await prisma.$transaction([
      prisma.keep.update({ where: { id }, data: { hiddenAt: hidden ? new Date() : null } }),
      ...(hidden ? [resolveReports(id, adminId)] : []),
    ]);
    return NextResponse.json({
      message: hidden ? 'Bookmark hidden.' : 'Bookmark visible again.',
    }, { status: 200 });
  });
}

export async function DELETE(_request: Request, { params }: Props) {
  return asAdmin(async (adminId) => {
    const id = parseKeepId((await params).id);
    if (id === null) return notFound();

    await prisma.$transaction([
      // First, because deleting the bookmark detaches its reports.
      resolveReports(id, adminId),
      prisma.keep.delete({ where: { id } }),
    ]);
    return NextResponse.json({ message: 'Bookmark deleted.' }, { status: 200 });
  });
}
