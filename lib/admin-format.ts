import { REPORT_REASONS } from '@/lib/report-schema';

export const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });
export const reasonLabel = new Map<string, string>(REPORT_REASONS.map(({ value, label }) => [value, label]));

export const person = (user: { nick: string | null; username: string | null } | null) => (
  user ? user.nick ?? user.username ?? 'noname' : 'Deleted account'
);
