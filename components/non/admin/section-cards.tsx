import type { ReactNode } from 'react';
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from 'lucide-react';

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export function SectionCards({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {children}
    </div>
  );
}

export function StatCard({ label, value, children }: { label: string; value: number; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-semibold">{value.toLocaleString('en-US')}</CardTitle>
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1 text-sm">{children}</CardFooter>
    </Card>
  );
}

// What was added in the last 30 days, next to the 30 days before.
export function Trend({ current, previous }: { current: number; previous: number }) {
  const Icon = current > previous ? TrendingUpIcon : current < previous ? TrendingDownIcon : MinusIcon;
  return (
    <>
      <div className="flex items-center gap-2 font-medium">
        {current.toLocaleString('en-US')} new in the last 30 days <Icon aria-hidden className="size-4" />
      </div>
      <div className="text-muted-foreground">{previous.toLocaleString('en-US')} in the 30 days before</div>
    </>
  );
}
