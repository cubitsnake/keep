// import Link from 'next/link';
import KeepList from '@/components/app/keep-list';
import KeepMock from '@/components/app/keep-mock';
import KeepNumber from '@/components/app/keep-number';
import KeepSearch from '@/components/app/keep-search';
import KeepPagination from '@/components/app/keep-pagination';

import type { Session } from 'next-auth';
import { SessionProvider } from "next-auth/react";
import { Suspense } from 'react';
import { prisma } from '@/prisma';
import KeepTagFilter from '@/components/app/keep-tag-filter';
import { tagsVisibleTo, visibleTo } from '@/lib/keep-visibility';

export default async function KeepWrap(props: {
  session?: Session | null;
  username?: string | null;
  query?: string | null;
  tag?: string;
  page?: number | null;
  itemsCount?: number | null;
  pagesCount?: number | null;
}) {
  const session = props.session;
  const username = props.username;
  const usermine = username ? { username: `${username}` } : {};
  const query = props.query ?? '';
  const tag = props.tag ?? '';
  const page = props.page || 1;
  const itemsCount = props.itemsCount || 12;
  const pagesCount = props.pagesCount || 2;

  const listKey = JSON.stringify([query, tag, page]);

  // Shared, so the count never gives away a bookmark that the list leaves out.
  const where = {
    AND: [
      { user: usermine },
      visibleTo(session?.user?.id),
      tag ? { tags: { some: { ...tagsVisibleTo(session?.user?.id), tag: { name: tag } } } } : {},
      {
        OR: [
          { title: { contains: query } },
          { description: { contains: query } },
          { url: { contains: query } },
        ],
      },
    ],
  };

  // don't await the data fetching function
  const totalItems = prisma.keep.count({
    where,
  });

  // don't await the data fetching function
  const keeps = prisma.keep.findMany({
    skip: (page - 1) * itemsCount,
    take: itemsCount,
    include: {
      user: {
        select: {
          nick: true,
          photo: true,
          username: username ? false : true,
        },
      },
      // Only the viewer's own. An undefined ID would match everyone's.
      reactions: {
        select: { type: true },
        where: { userId: session?.user?.id ?? '' },
      },
      reports: {
        select: { id: true },
        where: { reporterId: session?.user?.id ?? '' },
      },
      tags: {
        select: { userId: true, isPublic: true, tag: { select: { name: true } } },
        where: tagsVisibleTo(session?.user?.id),
        orderBy: { tag: { name: 'asc' } },
      },
      // Likes are public. Dislikes are not, so never send their count.
      _count: {
        select: { reactions: { where: { type: 'LIKE' } } },
      },
    },
    where,
    // By date, because an import adds bookmarks that were saved long ago.
    orderBy: [
      { createdAt: 'desc' },
      { id: 'desc' },
    ],
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-center">
        <div className="lg:col-span-2 flex flex-wrap gap-3 items-center">
          <Suspense key={listKey} fallback={<></>}>
            <KeepNumber totalItems={totalItems} />
          </Suspense>
          {tag && <KeepTagFilter tag={tag} />}
        </div>
        <div className="">
          <KeepSearch placeholder="Search..." />
        </div>
      </div>
      <div>
        <SessionProvider>
          <Suspense key={listKey} fallback={<KeepMock count={itemsCount} />}>
            <KeepList keeps={keeps} session={session} />
          </Suspense>
        </SessionProvider>
      </div>
      <div className="my-2">
        <Suspense key={listKey} fallback={<></>}>
          <KeepPagination totalItems={totalItems} itemsCount={itemsCount} pagesCount={pagesCount} />
        </Suspense>
      </div>
    </div>
  );
}
