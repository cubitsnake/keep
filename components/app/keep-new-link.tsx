import Link from 'next/link';
import { LucidePlus } from 'lucide-react';

import { KEEP_NEW_CARD_ID } from '@/components/app/keep-new-motion';
import { cn } from '@/lib/utils';
import { KEEP_NEW_PATH } from '@/lib/keep-new';

// The ribbon from the logo, 20 by 26.
const BOOKMARK = 'M3 0h14a3 3 0 0 1 3 3v23l-10-5-10 5V3a3 3 0 0 1 3-3z';

const cardClassName = [
  'absolute flex h-40 w-32 flex-col sm:h-52 sm:w-40 gap-2 rounded-lg border bg-background p-2.5 shadow-xl',
  'transition-transform duration-500 ease-[cubic-bezier(.2,1.4,.4,1)] motion-reduce:transition-none',
];

function SavedCard({ className, imageClassName }: { className: string; imageClassName: string }) {
  return (
    <div className={cn(cardClassName, className)}>
      <div className={cn('h-16 rounded-md sm:h-24', imageClassName)} />
      <div className="h-2 w-full rounded-full bg-foreground/25" />
      <div className="h-2 w-2/3 rounded-full bg-foreground/15" />
    </div>
  );
}

// A pocket of bookmarks. The blank card in front is the one that grows into the
// form, which opens in a dialog over this page.
export default function KeepNewLink() {
  return (
    <Link
      href={KEEP_NEW_PATH}
      // Fetched ahead so the card starts moving the moment it is clicked.
      prefetch
      scroll={false}
      className="group relative flex h-52 w-full sm:h-64 items-center overflow-hidden rounded-2xl bg-linear-[110deg,var(--color-major)_45%,var(--color-minor)] text-white shadow-lg outline-none transition-[scale,box-shadow] duration-300 hover:shadow-xl focus-visible:ring-[3px] focus-visible:ring-ring active:scale-[.985] motion-reduce:transition-none"
    >
      <svg
        aria-hidden
        className="absolute -inset-24 size-[calc(100%+12rem)] -rotate-12 text-white/15 transition-transform duration-1000 ease-out group-hover:translate-x-6 group-hover:-translate-y-4 motion-reduce:transition-none"
      >
        <defs>
          <pattern id="keep-new-pattern" width="72" height="72" patternUnits="userSpaceOnUse">
            <path d={BOOKMARK} fill="currentColor" transform="translate(6 4)" />
            <path d={BOOKMARK} fill="none" stroke="currentColor" strokeWidth="2" transform="translate(42 40)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#keep-new-pattern)" />
      </svg>

      <span className="relative flex min-w-0 flex-1 flex-col items-start gap-5 pl-5 pr-32 sm:pl-10 sm:pr-96">
        <span className="font-hero text-2xl/7 font-black tracking-tight text-balance sm:text-5xl/13">
          Found something worth keeping?
        </span>
        <span className="flex max-w-full items-center rounded-full bg-black/25 px-4 py-2 text-sm">
          <span className="truncate">Paste a link</span>
          <span className="hidden sm:inline">, we&apos;ll fill in the rest</span>
          <span aria-hidden className="ml-1 h-4 w-0.5 flex-none animate-pulse bg-white motion-reduce:animate-none" />
        </span>
      </span>

      <span aria-hidden className="absolute inset-y-0 right-0 w-32 sm:w-96">
        <SavedCard
          className="top-16 right-52 hidden -rotate-12 group-hover:-translate-x-5 group-hover:-translate-y-3 group-hover:-rotate-[20deg] group-focus-visible:-translate-x-5 sm:flex"
          imageClassName="bg-linear-to-br from-chart-4 to-chart-5"
        />
        <SavedCard
          className="top-12 right-4 rotate-12 group-hover:translate-x-3 group-hover:-translate-y-2 group-hover:rotate-[18deg] group-focus-visible:translate-x-3 sm:right-12"
          imageClassName="bg-linear-to-br from-chart-2 to-chart-3"
        />
        <span
          id={KEEP_NEW_CARD_ID}
          className={cn(
            cardClassName,
            'top-18 -right-4 items-center -rotate-3 pt-8 sm:top-20 sm:pt-12 text-foreground group-hover:-translate-y-6 group-hover:rotate-0 group-focus-visible:-translate-y-6 sm:right-32',
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-major text-white transition-transform duration-500 group-hover:rotate-90 motion-reduce:transition-none">
            <LucidePlus />
          </span>
        </span>
      </span>
    </Link>
  );
}
