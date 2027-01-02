import Form from 'next/form';
import Link from 'next/link';

import KeepActions from '@/components/non/admin/keep-actions';
import Pager, { clampPage, PAGE_SIZE } from '@/components/non/admin/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { normalizePage, normalizeQuery } from '@/lib/pagination';
import { prisma } from '@/prisma';

type Param = string | string[] | undefined;
const first = (value: Param) => (Array.isArray(value) ? value[0] : value);

export default async function AdminKeeps(props: {
  searchParams: Promise<{ query?: Param; show?: Param; page?: Param }>;
}) {
  await requireAdmin();
  const search = await props.searchParams;
  const query = normalizeQuery(first(search.query)).trim();
  const isHiddenOnly = first(search.show) === 'hidden';

  // What a private bookmark says is its author's business, so those are only
  // counted, and a search doesn't tell whether one matches.
  const contains = { contains: query, mode: 'insensitive' as const };
  const where = {
    isPublic: true,
    ...(isHiddenOnly && { hiddenAt: { not: null } }),
    ...(query && {
      OR: [
        { title: contains },
        { description: contains },
        { url: contains },
        { user: { OR: [{ nick: contains }, { username: contains }] } },
      ],
    }),
  };
  const [total, privateKeeps] = await Promise.all([
    prisma.keep.count({ where }),
    prisma.keep.count({ where: { isPublic: false } }),
  ]);
  const page = clampPage(normalizePage(first(search.page)), total);
  const keeps = await prisma.keep.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      title: true,
      url: true,
      views: true,
      hiddenAt: true,
      createdAt: true,
      user: { select: { nick: true, username: true } },
      _count: { select: { reports: true } },
    },
  });
  const href = (to: { hidden?: boolean; page?: number }) => {
    const params = new URLSearchParams();
    if (query) params.set('query', query);
    if (to.hidden ?? isHiddenOnly) params.set('show', 'hidden');
    if (to.page) params.set('page', String(to.page));
    return `/admin/keeps?${params}`;
  };

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Bookmarks to show" className="flex gap-2">
          {[{ label: 'All', hidden: false }, { label: 'Hidden', hidden: true }].map(({ label, hidden }) => (
            <Button
              key={label}
              size="sm"
              variant={hidden === isHiddenOnly ? 'secondary' : 'ghost'}
              nativeButton={false}
              render={<Link href={href({ hidden })} aria-current={hidden === isHiddenOnly ? 'page' : undefined} />}
            >
              {label}
            </Button>
          ))}
        </nav>
        <Form action="/admin/keeps" className="flex gap-2">
          {isHiddenOnly && <input type="hidden" name="show" value="hidden" />}
          <Input
            key={query}
            type="search"
            name="query"
            defaultValue={query}
            maxLength={200}
            aria-label="Search by title, description, URL or author"
            placeholder="Title, URL or author"
            className="h-8 w-56"
          />
          <Button type="submit" size="sm" variant="outline">Search</Button>
        </Form>
      </div>

      <p className="text-sm text-muted-foreground">
        {total.toLocaleString('en-US')} {query || isHiddenOnly ? 'found' : 'public'}.{' '}
        {privateKeeps.toLocaleString('en-US')} private in total, not listed here.
      </p>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Bookmark</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Saved</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Reports</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {keeps.map((keep) => (
              <TableRow key={keep.id}>
                <TableCell className="min-w-52 max-w-sm space-y-1 whitespace-normal">
                  <div className="line-clamp-2 font-medium break-words">
                    {keep.hiddenAt && <Badge variant="destructive" className="mr-1.5">Hidden</Badge>}
                    {keep.title}
                  </div>
                  {keep.url && (
                    <a
                      href={keep.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="line-clamp-1 break-all text-muted-foreground hover:underline"
                    >
                      {keep.url}
                    </a>
                  )}
                </TableCell>
                <TableCell className="max-w-40 truncate">{person(keep.user)}</TableCell>
                <TableCell>{dateTime.format(keep.createdAt)}</TableCell>
                <TableCell className="text-right tabular-nums">{keep.views.toLocaleString('en-US')}</TableCell>
                <TableCell className="text-right tabular-nums">{keep._count.reports.toLocaleString('en-US')}</TableCell>
                <TableCell><KeepActions keep={{ id: keep.id, isHidden: !!keep.hiddenAt }} /></TableCell>
              </TableRow>
            ))}
            {!keeps.length && (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No bookmarks found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Pager page={page} total={total} href={(to) => href({ page: to })} />
    </div>
  );
}
