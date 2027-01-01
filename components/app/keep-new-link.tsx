import Link from 'next/link';

import { KEEP_NEW_PATH } from '@/lib/keep-new';

// Looks like the URL field but opens the real form, in a dialog over this page.
export default function KeepNewLink() {
  return (
    <Link
      href={KEEP_NEW_PATH}
      scroll={false}
      aria-label="Add a bookmark"
      className="flex h-9 w-full min-w-0 cursor-text items-center rounded-md border border-input bg-transparent px-3 py-1 text-base text-muted-foreground shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
    >
      <span className="truncate">URL (Start with http:// or https://)</span>
    </Link>
  );
}
