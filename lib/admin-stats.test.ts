import { describe, expect, it } from 'vitest';
import { countByDay, startOfDays, sumDays } from './admin-stats';

// 00:30 on January 2 in Seoul, still January 1 in UTC
const now = new Date('2027-01-01T15:30:00Z');

describe('admin stats', () => {
  it('starts days at midnight in Seoul', () => {
    expect(startOfDays(1, now).toISOString()).toBe('2027-01-01T15:00:00.000Z');
    expect(startOfDays(30, now).toISOString()).toBe('2026-12-03T15:00:00.000Z');
    expect(startOfDays(1, new Date('2027-01-01T15:00:00Z')).toISOString()).toBe('2027-01-01T15:00:00.000Z');
    expect(startOfDays(1, new Date('2027-01-01T14:59:59Z')).toISOString()).toBe('2026-12-31T15:00:00.000Z');
  });

  it('counts each day, with zeros, and leaves out other days', () => {
    const days = countByDay(3, {
      users: [new Date('2027-01-01T15:00:00Z'), new Date('2026-12-30T14:59:59Z')],
      keeps: [new Date('2027-01-01T14:59:59Z'), new Date('2027-01-01T00:00:00Z'), new Date('2030-01-01T00:00:00Z')],
    }, now);

    expect(days).toEqual([
      { date: '2026-12-31', users: 0, keeps: 0 },
      { date: '2027-01-01', users: 0, keeps: 2 },
      { date: '2027-01-02', users: 1, keeps: 0 },
    ]);
    expect(sumDays(days, 'keeps')).toBe(2);
  });
});
