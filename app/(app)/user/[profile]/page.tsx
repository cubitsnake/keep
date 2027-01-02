import { notFound } from 'next/navigation';

import KeepWrap from "@/components/app/keep-wrap";

import {
  LucideCircleUser,
  LucideEarth,
} from "lucide-react";

import { auth } from "@/auth";
import { SessionProvider } from "next-auth/react";
import { prisma } from '@/prisma';
import { cssUrl } from '@/lib/css-url';
import { normalizePage, normalizeQuery } from '@/lib/pagination';
import { readTagParam } from '@/lib/tag';
import { usernamePattern } from '@/lib/settings-schema';

export default async function Profile(props: {
  params: Promise<{ profile: string }>;
  searchParams?: Promise<{
    query?: string;
    page?: string;
    tag?: string | string[];
  }>;
}) {
  const session = await auth();
  const search = await props.searchParams;
  const query = normalizeQuery(search?.query);
  const page = normalizePage(search?.page);
  const tag = readTagParam(search?.tag);

  const { profile } = await props.params;
  // Also keeps LIKE wildcards out of the case-insensitive lookup.
  if (!usernamePattern.test(profile)) notFound();
  const userinfo = await prisma.user.findFirst({
    select: {
      username: true,
      nick: true,
      bio: true,
      url: true,
      photo: true,
    },
    where: {
      username: { equals: profile, mode: 'insensitive' },
    },
  });
  if (!userinfo) notFound();
  const { username } = userinfo;

  return (
    <>
      <div className="border-b bg-linear-[130deg,var(--accent),var(--primary-foreground),var(--accent)]">
        <div className="relative m-auto -mb-10 size-28">
          <div className="absolute z-11 -top-8 overflow-hidden size-full rounded-full bg-muted flex justify-center items-center bg-center bg-cover bg-no-repeat" style={{ backgroundImage: cssUrl(userinfo.photo, '/pfimg.svg') }}></div>
        </div>
        <div className="section text-center">
          <div className="my-5 text-4xl">
            {username}&apos;s profile
          </div>
          <div className="text-sm/5 text-muted-foreground">
            {userinfo.bio || 'Bio, Bio, Bio!'}
          </div>
          <hr className="my-5" />
          <div className="my-5 md:flex gap-5 justify-center items-center">
            {userinfo.nick && (
              <div className="flex gap-2 justify-center items-center">
                <div><LucideCircleUser size={16} /></div>
                <div>{userinfo.nick}</div>
              </div>
            )}
            {userinfo.url && (
              <div className="flex gap-2 justify-center items-center">
                <div><LucideEarth size={16} /></div>
                <div>{userinfo.url}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="my-5">
          <SessionProvider>
            <KeepWrap 
              session={session}
              username={username}
              query={query}
              tag={tag}
              page={page}
              itemsCount={12}
              pagesCount={2}
            />
          </SessionProvider>
        </div>
      </div>
    </>
  );
}
