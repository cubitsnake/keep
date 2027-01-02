import Link from 'next/link';

import ReportActions from '@/components/non/admin/report-actions';
import { Badge } from '@/components/ui/badge';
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
import { normalizePage } from '@/lib/pagination';
import { REPORT_REASONS } from '@/lib/report-schema';
import { prisma } from '@/prisma';

const PAGE_SIZE = 20;
const TABS = [
  { status: 'OPEN', label: 'Open' },
  { status: 'RESOLVED', label: 'Resolved' },
  { status: 'DISMISSED', label: 'Dismissed' },
] as const;

const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });
const reasonLabel = new Map<string, string>(REPORT_REASONS.map(({ value, label }) => [value, label]));

const person = (user: { nick: string | null; username: string | null } | null) => (
  user ? user.nick ?? user.username ?? 'noname' : 'Deleted account'
);

export default async function AdminReports(props: {
  searchParams: Promise<{ status?: string | string[]; page?: string }>;
}) {
  await requireAdmin();
  const search = await props.searchParams;
  const { status } = TABS.find((tab) => tab.status.toLowerCase() === search.status) ?? TABS[0];
  const page = normalizePage(search.page);

  const [total, reports] = await Promise.all([
    prisma.report.count({ where: { status } }),
    prisma.report.findMany({
      where: { status },
      orderBy: status === 'OPEN' ? [{ createdAt: 'desc' }, { id: 'desc' }] : [{ handledAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        reporter: { select: { nick: true, username: true } },
        handledBy: { select: { nick: true, username: true } },
        keep: {
          select: {
            id: true,
            title: true,
            description: true,
            url: true,
            isPublic: true,
            hiddenAt: true,
            user: { select: { nick: true, username: true } },
            _count: { select: { reports: true } },
          },
        },
      },
    }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const href = (to: number) => `/admin/reports?status=${status.toLowerCase()}&page=${to}`;

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <nav aria-label="Report status" className="flex gap-2">
        {TABS.map((tab) => (
          <Button
            key={tab.status}
            size="sm"
            variant={tab.status === status ? 'secondary' : 'ghost'}
            nativeButton={false}
            render={<Link href={`/admin/reports?status=${tab.status.toLowerCase()}`} aria-current={tab.status === status ? 'page' : undefined} />}
          >
            {tab.label}
          </Button>
        ))}
      </nav>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Bookmark when reported</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Reported</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map(({ id, keep, ...report }) => {
              // A bookmark made private since then is its author's business again,
              // so don't show what it says now.
              const isEdited = keep?.isPublic && (
                keep.title !== report.keepTitle || keep.url !== report.keepUrl || keep.description !== report.keepDescription
              );
              return (
                <TableRow key={id} className="*:align-top">
                  <TableCell className="min-w-60 max-w-md space-y-1 whitespace-normal">
                    <div className="font-medium break-words">{report.keepTitle}</div>
                    {report.keepUrl && (
                      <a
                        href={report.keepUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="block break-all text-muted-foreground hover:underline"
                      >
                        {report.keepUrl}
                      </a>
                    )}
                    {report.keepDescription && (
                      <p className="line-clamp-3 break-words text-muted-foreground">{report.keepDescription}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {!keep && <Badge variant="outline">Deleted</Badge>}
                      {keep?.hiddenAt && <Badge variant="destructive">Hidden</Badge>}
                      {keep && !keep.isPublic && <Badge variant="outline">Now private</Badge>}
                      {isEdited && <Badge variant="outline">Edited since</Badge>}
                      {keep && keep._count.reports > 1 && (
                        <Badge variant="secondary">{keep._count.reports} reports</Badge>
                      )}
                      {keep && <span className="text-xs text-muted-foreground">by {person(keep.user)}</span>}
                    </div>
                    {isEdited && (
                      <div className="border-l-2 pl-2 text-xs text-muted-foreground">
                        <div className="break-words">Now: {keep.title}</div>
                        <div className="break-all">{keep.url}</div>
                        {keep.description && <p className="line-clamp-2 break-words">{keep.description}</p>}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="min-w-40 max-w-xs space-y-1 whitespace-normal">
                    <div>{reasonLabel.get(report.reason)}</div>
                    {report.detail && (
                      <p className="whitespace-pre-wrap break-words text-muted-foreground">{report.detail}</p>
                    )}
                  </TableCell>
                  <TableCell className="space-y-1">
                    <div>{dateTime.format(report.createdAt)}</div>
                    <div className="text-muted-foreground">by {person(report.reporter)}</div>
                    {report.handledAt && (
                      <div className="text-muted-foreground">
                        Closed {dateTime.format(report.handledAt)} by {person(report.handledBy)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="min-w-56 whitespace-normal">
                    <ReportActions
                      reportId={id}
                      isOpen={status === 'OPEN'}
                      keep={keep && { id: keep.id, isHidden: !!keep.hiddenAt }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
            {!reports.length && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                  {status === 'OPEN' ? 'No open reports.' : 'Nothing here yet.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          {page > 1 && <Button size="sm" variant="outline" nativeButton={false} render={<Link href={href(page - 1)} />}>Previous</Button>}
          <span className="text-muted-foreground">Page {page} of {pages}</span>
          {page < pages && <Button size="sm" variant="outline" nativeButton={false} render={<Link href={href(page + 1)} />}>Next</Button>}
        </div>
      )}
    </div>
  );
}
