import { NextResponse } from 'next/server';
import { asAdmin } from '@/lib/admin';
import { parseKeepId } from '@/lib/keep-id';
import { handleReportSchema } from '@/lib/moderation-schema';
import { prisma } from '@/prisma';

type Props = {
  params: Promise<{ id: string }>;
};

// Closes one report and leaves the bookmark alone.
export async function PUT(request: Request, { params }: Props) {
  return asAdmin(async (adminId) => {
    const id = parseKeepId((await params).id);
    if (id === null) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });

    const parsed = handleReportSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });

    const { count } = await prisma.report.updateMany({
      where: { id, status: 'OPEN' },
      data: { status: parsed.data.status, handledById: adminId, handledAt: new Date() },
    });
    if (!count) {
      return NextResponse.json({ error: 'This report was already handled.' }, { status: 409 });
    }
    return NextResponse.json({
      message: parsed.data.status === 'DISMISSED' ? 'Report dismissed.' : 'Report resolved.',
    }, { status: 200 });
  });
}
