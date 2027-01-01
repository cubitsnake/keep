'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

import BorderBeam from '@/components/app/border-beam';
import { KEEP_NEW_TRIGGER_ID } from '@/components/app/keep-new-motion';
import { Badge } from '@/components/ui/badge';
import { KEEP_NEW_PARAM, KEEP_NEW_PATH, TRIGGER_SIGN_IN_PATH } from '@/lib/keep-new';

// The ribbon from the logo, 20 by 26.
const BOOKMARK = 'M3 0h14a3 3 0 0 1 3 3v23l-10-5-10 5V3a3 3 0 0 1 3-3z';

// Looks like a field, but grows into the form, in a dialog over this page.
// Signed-out visitors go straight to sign-in, and the form opens on their return.
export default function KeepNewLink({ signedIn }: { signedIn: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!signedIn) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has(KEEP_NEW_PARAM)) return;
    // Dropped first, so that closing the form or reloading does not reopen it.
    url.searchParams.delete(KEEP_NEW_PARAM);
    window.history.replaceState(null, '', url);
    link.current?.click();
  }, [signedIn]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // `code`, because Option+K types a symbol on a Mac.
      if (event.code !== 'KeyK' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.repeat || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      link.current?.click();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="group relative flex h-26 items-center justify-center sm:h-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -inset-y-5 overflow-hidden mask-[radial-gradient(closest-side,black_35%,transparent)]"
      >
        <svg className="absolute -inset-24 size-[calc(100%+12rem)] -rotate-12 transition-transform duration-1000 ease-out group-hover:translate-x-4 group-hover:-translate-y-3 motion-reduce:transition-none">
          <defs>
            <pattern id="keep-new-pattern" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d={BOOKMARK} className="fill-foreground/5" transform="translate(6 4)" />
              <path d={BOOKMARK} className="fill-none stroke-foreground/8" strokeWidth="2" transform="translate(42 40)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#keep-new-pattern)" />
        </svg>
      </div>

      <Link
        ref={link}
        id={KEEP_NEW_TRIGGER_ID}
        href={signedIn ? KEEP_NEW_PATH : TRIGGER_SIGN_IN_PATH}
        // Fetched ahead so the dialog starts growing the moment it is clicked.
        prefetch={signedIn ? true : null}
        scroll={!signedIn}
        aria-keyshortcuts="Alt+K"
        className="relative flex h-14 w-full max-w-xl cursor-pointer items-center justify-between gap-4 rounded-lg border-2 bg-card px-5 text-lg text-muted-foreground shadow-xl shadow-black/15 outline-none transition-[color,border-color,box-shadow,scale,translate] dark:shadow-black/60 duration-300 hover:border-ring hover:text-foreground hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-black/25 dark:hover:shadow-black/80 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:translate-y-0 active:scale-[.985] motion-reduce:transition-none"
      >
        <BorderBeam />
        <span className="truncate">Keep your bookmark!</span>
        <Badge aria-hidden variant="secondary" className="pointer-coarse:hidden">
          <kbd>Alt</kbd> + <kbd>K</kbd>
        </Badge>
      </Link>
    </div>
  );
}
