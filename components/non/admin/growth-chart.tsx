'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { type Day, sumDays } from '@/lib/admin-stats';

const RANGES = [7, 30, 90];
// Users and bookmarks differ too much in number to share a scale, so each has its own chart.
const SERIES = [
  { key: 'users', label: 'New users' },
  { key: 'keeps', label: 'New bookmarks' },
] as const;
const config = {
  count: { theme: { light: '#257de0', dark: '#338ced' } },
} satisfies ChartConfig;

const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const formatDay = (date: string) => monthDay.format(new Date(date));

export default function GrowthChart({ days }: { days: Day[] }) {
  const [range, setRange] = useState(30);
  const shown = days.slice(-range);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle>New each day</CardTitle>
          <CardDescription>Imported bookmarks count on the day they were first saved.</CardDescription>
        </div>
        <ToggleGroup
          aria-label="Range"
          variant="outline"
          value={[String(range)]}
          // Pressing the current range would leave none selected.
          onValueChange={([value]) => value && setRange(Number(value))}
        >
          {RANGES.map((value) => (
            <ToggleGroupItem key={value} value={String(value)} className="h-8 px-2.5">
              {value} days
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-6 @3xl/main:grid-cols-2">
          {SERIES.map(({ key, label }) => (
            <section key={key} aria-label={label} className="min-w-0 space-y-2">
              <h3 className="text-sm text-muted-foreground">
                {label} <span className="ml-1 font-semibold text-foreground">{sumDays(shown, key).toLocaleString('en-US')}</span>
              </h3>
              <ChartContainer config={config} className="aspect-auto h-48 w-full">
                <BarChart accessibilityLayer data={shown} syncId="growth" margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={formatDay} />
                  <YAxis
                    width={36}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tickCount={4}
                    domain={[0, (max: number) => Math.max(max, 3)]}
                  />
                  <ChartTooltip
                    content={({ active, payload }) => {
                      const day: Day | undefined = payload?.[0]?.payload;
                      return active && day ? (
                        <div className="rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl">
                          <div className="text-muted-foreground">{formatDay(day.date)}</div>
                          <div>
                            <span className="font-semibold tabular-nums">{day[key].toLocaleString('en-US')}</span>{' '}
                            <span className="text-muted-foreground">{label.toLowerCase()}</span>
                          </div>
                        </div>
                      ) : null;
                    }}
                  />
                  <Bar dataKey={key} name={label} fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                </BarChart>
              </ChartContainer>
            </section>
          ))}
        </div>
        <details className="text-sm">
          <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Show as a table</summary>
          <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Day</TableHead>
                  {SERIES.map(({ key, label }) => <TableHead key={key} className="text-right">{label}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.toReversed().map((day) => (
                  <TableRow key={day.date}>
                    <TableCell>{formatDay(day.date)}</TableCell>
                    {SERIES.map(({ key }) => <TableCell key={key} className="text-right tabular-nums">{day[key].toLocaleString('en-US')}</TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
