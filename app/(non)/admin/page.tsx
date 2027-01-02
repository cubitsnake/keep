import Link from 'next/link';

import GrowthChart from '@/components/non/admin/growth-chart';
import { SectionCards, StatCard, Trend } from '@/components/non/admin/section-cards';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { requireAdmin } from '@/lib/admin';
import { dateTime, person, reasonLabel } from '@/lib/admin-format';
import { countByDay, startOfDays, sumDays } from '@/lib/admin-stats';
import { prisma } from '@/prisma';

export default async function Admin() {
  await requireAdmin();

  const now = new Date();
  const since = { createdAt: { gte: startOfDays(90, now) } };
  const last30 = startOfDays(30, now);
  const [users, keeps, privateKeeps, openReports, newUsers, newKeeps, reactions, reactionsBefore, reports] = await Promise.all([
    prisma.user.count(),
    prisma.keep.count(),
    prisma.keep.count({ where: { isPublic: false } }),
    prisma.report.count({ where: { status: 'OPEN' } }),
    prisma.user.findMany({ where: since, select: { createdAt: true } }),
    prisma.keep.findMany({ where: since, select: { createdAt: true } }),
    prisma.reaction.count({ where: { createdAt: { gte: last30 } } }),
    prisma.reaction.count({ where: { createdAt: { gte: startOfDays(60, now), lt: last30 } } }),
    prisma.report.findMany({
      where: { status: 'OPEN' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 10,
      select: {
        id: true,
        keepTitle: true,
        reason: true,
        createdAt: true,
        reporter: { select: { nick: true, username: true } },
      },
    }),
  ]);
  const days = countByDay(90, {
    users: newUsers.map(({ createdAt }) => createdAt),
    keeps: newKeeps.map(({ createdAt }) => createdAt),
  }, now);
  const trend = (key: 'users' | 'keeps') => (
    <Trend current={sumDays(days.slice(-30), key)} previous={sumDays(days.slice(-60, -30), key)} />
  );

  return (
    <div className="@container/main flex flex-col gap-4 p-4 lg:gap-6 lg:p-6">
      <SectionCards>
        <StatCard label="Users" value={users}>{trend('users')}</StatCard>
        <StatCard label={`Bookmarks (${privateKeeps.toLocaleString('en-US')} private)`} value={keeps}>{trend('keeps')}</StatCard>
        <StatCard label="Open reports" value={openReports}>
          <div className="font-medium">{openReports ? 'Waiting for a decision' : 'Nothing to handle'}</div>
          <Link href="/admin/reports" className="text-muted-foreground underline underline-offset-4">Go to reports</Link>
        </StatCard>
        <StatCard label="Reactions in the last 30 days" value={reactions}>
          <div className="font-medium">Likes and dislikes</div>
          <div className="text-muted-foreground">{reactionsBefore.toLocaleString('en-US')} in the 30 days before</div>
        </StatCard>
      </SectionCards>

      <GrowthChart days={days} />

      <section aria-labelledby="latest-reports" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="latest-reports" className="font-semibold">Latest open reports</h2>
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/admin/reports" />}>View all</Button>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Bookmark when reported</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Reported by</TableHead>
                <TableHead>Reported</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="max-w-xs min-w-40 truncate font-medium">{report.keepTitle}</TableCell>
                  <TableCell>{reasonLabel.get(report.reason)}</TableCell>
                  <TableCell>{person(report.reporter)}</TableCell>
                  <TableCell>{dateTime.format(report.createdAt)}</TableCell>
                </TableRow>
              ))}
              {!reports.length && (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No open reports.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
