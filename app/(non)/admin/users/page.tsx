import Link from 'next/link';

import Pager, { clampPage, PAGE_SIZE } from '@/components/non/admin/pager';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { requireAdmin } from '@/lib/admin';
import { dateTime, person } from '@/lib/admin-format';
import { normalizePage } from '@/lib/pagination';
import { prisma } from '@/prisma';

export default async function AdminUsers(props: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const search = await props.searchParams;
  const total = await prisma.user.count();
  const page = clampPage(normalizePage(search.page), total);
  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      nick: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { Keeps: true } },
    },
  });

  // A report points to a bookmark, not to its author. Once the bookmark is
  // deleted, nothing says whose it was, so those aren't counted.
  const reported = await prisma.keep.findMany({
    where: { userId: { in: users.map(({ id }) => id) }, reports: { some: {} } },
    select: { userId: true, _count: { select: { reports: true } } },
  });
  const reports = new Map<string, number>();
  for (const { userId, _count } of reported) reports.set(userId, (reports.get(userId) ?? 0) + _count.reports);

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <p className="text-sm text-muted-foreground">
        {total.toLocaleString('en-US')} {total === 1 ? 'user' : 'users'}. Reports on deleted bookmarks aren&apos;t counted.
      </p>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Bookmarks</TableHead>
              <TableHead className="w-24 text-right whitespace-normal">Reports received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="max-w-xs min-w-32">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium">{person(user)}</span>
                    {user.role === 'admin' && <Badge variant="secondary">Admin</Badge>}
                  </div>
                </TableCell>
                <TableCell>
                  {user.username
                    ? <Link href={`/user/${user.username}`} className="hover:underline">@{user.username}</Link>
                    : <span className="text-muted-foreground">Not set</span>}
                </TableCell>
                <TableCell className="max-w-64 truncate" title={user.email}>{user.email}</TableCell>
                <TableCell>{dateTime.format(user.createdAt)}</TableCell>
                <TableCell className="text-right tabular-nums">{user._count.Keeps.toLocaleString('en-US')}</TableCell>
                <TableCell className="text-right tabular-nums">{(reports.get(user.id) ?? 0).toLocaleString('en-US')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Pager page={page} total={total} href={(to) => `/admin/users?page=${to}`} />
    </div>
  );
}
