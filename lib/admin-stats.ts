const DAY = 24 * 60 * 60 * 1000;
// Days start at midnight in Seoul, which has no daylight saving time.
const SEOUL = 9 * 60 * 60 * 1000;

export type Day = { date: string; users: number; keeps: number };

// The start of the first of the last `days` days, today included.
export function startOfDays(days: number, now = new Date()) {
  return new Date(Math.floor((now.getTime() + SEOUL) / DAY - (days - 1)) * DAY - SEOUL);
}

const dayOf = (date: Date) => new Date(date.getTime() + SEOUL).toISOString().slice(0, 10);

// One entry per day, oldest first, with a zero for a day without any.
export function countByDay(days: number, { users, keeps }: { users: Date[]; keeps: Date[] }, now = new Date()): Day[] {
  const start = startOfDays(days, now).getTime();
  const result = new Map(Array.from({ length: days }, (_, index) => {
    const date = dayOf(new Date(start + index * DAY));
    return [date, { date, users: 0, keeps: 0 }];
  }));
  for (const date of users) {
    const day = result.get(dayOf(date));
    if (day) day.users += 1;
  }
  for (const date of keeps) {
    const day = result.get(dayOf(date));
    if (day) day.keeps += 1;
  }
  return [...result.values()];
}

export const sumDays = (days: Day[], key: 'users' | 'keeps') => days.reduce((sum, day) => sum + day[key], 0);
