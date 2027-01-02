'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LucideX } from "lucide-react";

import { Badge } from "@/components/ui/badge";

// Shows which hashtag the list is filtered by. Clicking it removes the filter.
export default function KeepTagFilter({ tag }: { tag: string }) {
  const pathname = usePathname();
  const params = new URLSearchParams(useSearchParams());
  params.delete('tag');
  params.delete('page');

  return (
    <Badge
      variant="secondary"
      className="max-w-full hover:bg-secondary/80"
      render={<Link href={params.size ? `${pathname}?${params}` : pathname} aria-label={`Stop filtering by #${tag}`} />}
    >
      <span className="truncate">#{tag}</span>
      <LucideX />
    </Badge>
  );
}
