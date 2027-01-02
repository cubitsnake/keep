// import Link from 'next/link';
import Header from '@/components/app/header';
import Footer from '@/components/app/footer';
import KeepNewLink from "@/components/app/keep-new-link";
import KeepWrap from "@/components/app/keep-wrap";

import { auth } from "@/auth";
import { SessionProvider } from "next-auth/react";
import { normalizePage, normalizeQuery } from '@/lib/pagination';
import { readTagParam } from '@/lib/tag';
// import { PrismaClient } from '@/prisma/client';
// const prisma = new PrismaClient();

export default async function Home(props: {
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

  return (
    <>
      <Header />
      <main>
        <div className="section">
          <div className="my-5">
            <KeepNewLink signedIn={!!session} />
          </div>

          <div className="my-5">
            <SessionProvider>
              <KeepWrap 
                session={session}
                query={query}
                tag={tag}
                page={page}
                itemsCount={12}
                pagesCount={2}
              />
            </SessionProvider>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
