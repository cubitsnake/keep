import Link from 'next/link';

import { Button } from '@/components/ui/button';

export const PAGE_SIZE = 20;

// The last page when the requested one no longer exists, such as after a delete.
export function clampPage(page: number, total: number) {
  return Math.min(page, Math.max(Math.ceil(total / PAGE_SIZE), 1));
}

export default function Pager({ page, total, href }: { page: number; total: number; href: (page: number) => string }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-end gap-2 text-sm">
      {page > 1 && <Button size="sm" variant="outline" nativeButton={false} render={<Link href={href(page - 1)} />}>Previous</Button>}
      <span className="text-muted-foreground">Page {page} of {pages}</span>
      {page < pages && <Button size="sm" variant="outline" nativeButton={false} render={<Link href={href(page + 1)} />}>Next</Button>}
    </nav>
  );
}
