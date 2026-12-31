import { describe, it, expect } from 'vitest';
import { parseSessionEnd, parseSessionStart } from '../../../backend/src/modules/class-bookings/class-bookings.service';
import { computeMembershipStatus, formatDate } from '../../../backend/src/modules/memberships/memberships.status';

// Added on 31 Dec 2026 to close the one branch the first suite missed.
describe('Extra white-box paths: computeMembershipStatus (TC-024)', () => {
  const now = new Date(Date.UTC(2026, 7, 10, 12, 0, 0));

  it('Path 9: a freeze whose end is before its start adds 0 days', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-08-05', endDate: '2026-08-02' }],
      now
    );
    expect(res.status).toBe('active');
    expect(formatDate(res.coveredThrough)).toBe('2026-08-30');
  });

  it('Path 10: two past freezes are added together (loop runs twice)', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-07-01', durationDays: 30, cancelledAt: null },
      [
        { startDate: '2026-07-05', endDate: '2026-07-09' },
        { startDate: '2026-07-20', endDate: '2026-07-29' },
      ],
      now
    );
    expect(res.status).toBe('active'); // Jul 30 + 5 + 10 days = Aug 14
    expect(formatDate(res.coveredThrough)).toBe('2026-08-14');
  });
});

describe('Extra white-box paths: parseSessionEnd (TC-031)', () => {
  it('Path 8: a normal AM end time is read as is', () => {
    const end = parseSessionEnd('2026-09-15', '08:00 AM - 09:15 AM');
    expect([end?.getHours(), end?.getMinutes()]).toEqual([9, 15]);
  });

  // DEF-026 (open). it.fails = this assertion is right but the product breaks it today.
  // When the bug is fixed, this test turns red: change it.fails to it.
  it.fails('DEF-026: a class that ends at 12:00 AM must end after it starts', () => {
    const start = parseSessionStart('2026-09-15', '11:00 PM - 12:00 AM')!;
    const end = parseSessionEnd('2026-09-15', '11:00 PM - 12:00 AM')!;
    expect(end.getTime()).toBeGreaterThan(start.getTime());
  });
});
