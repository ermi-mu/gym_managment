import { describe, it, expect } from 'vitest';
import {
  computeMembershipStatus,
  minutesOfDayInGymTz,
  daysUntil,
  formatDate,
  today,
  addDaysToDate,
} from '../../../backend/src/modules/memberships/memberships.status';

describe('White-Box CFG & Basis Path Tests: computeMembershipStatus (TC-024)', () => {
  // Reference "now": 2026-08-10 12:00:00 UTC -> 15:00 in Addis Ababa (UTC+3) -> calendar day 2026-08-10
  const nowMidDay = new Date(Date.UTC(2026, 7, 10, 12, 0, 0));

  it('Path 1: Cancelled membership always returns status "cancelled" regardless of active dates or freezes', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: '2026-08-05T10:00:00Z' },
      [{ startDate: '2026-08-02', endDate: null }],
      nowMidDay
    );
    expect(res.status).toBe('cancelled');
    expect(formatDate(res.coveredThrough)).toBe('2026-09-08'); // 30d - 1 + 9 freeze days (Aug 2..10 inclusive)
    expect(formatDate(res.renewalStart)).toBe('2026-09-09');
  });

  it('Path 2: Open freeze (endDate === null, started <= today) returns "frozen" and extends coveredThrough', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-08-08', endDate: null }],
      nowMidDay
    );
    expect(res.status).toBe('frozen');
    // Aug 8, 9, 10 = 3 paused days -> Aug 1 + (30 - 1 + 3) = Sep 2
    expect(formatDate(res.coveredThrough)).toBe('2026-09-02');
    expect(formatDate(res.renewalStart)).toBe('2026-09-03');
  });

  it('Path 3: Closed freeze covering today (endDate >= today) returns "frozen"', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-08-05', endDate: '2026-08-10' }],
      nowMidDay
    );
    expect(res.status).toBe('frozen');
    // Aug 5..10 = 6 paused days -> Aug 1 + 29 + 6 = Sep 5
    expect(formatDate(res.coveredThrough)).toBe('2026-09-05');
  });

  it('Path 4: Future freeze (startDate > today) does NOT trigger frozen and contributes 0 frozen days', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-08-15', endDate: '2026-08-20' }],
      nowMidDay
    );
    expect(res.status).toBe('active');
    expect(formatDate(res.coveredThrough)).toBe('2026-08-30');
  });

  it('Path 5: Future open freeze (startDate > today, endDate === null) yields negative diff -> clamped to 0 days', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-08-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-08-12', endDate: null }],
      nowMidDay
    );
    expect(res.status).toBe('active');
    expect(formatDate(res.coveredThrough)).toBe('2026-08-30');
  });

  it('Path 6: Active membership with past closed freeze extends coveredThrough accurately', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-07-01', durationDays: 30, cancelledAt: null },
      [{ startDate: '2026-07-10', endDate: '2026-07-24' }], // 15 paused days
      nowMidDay
    );
    // Base end: Jul 30 + 15 = Aug 14 -> on Aug 10 still active
    expect(res.status).toBe('active');
    expect(formatDate(res.coveredThrough)).toBe('2026-08-14');
  });

  it('Path 7: Boundary exact last valid day (today === coveredThrough) is still "active"', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-07-12', durationDays: 30, cancelledAt: null },
      [],
      nowMidDay
    );
    // Jul 12 + 29 days = Aug 10
    expect(formatDate(res.coveredThrough)).toBe('2026-08-10');
    expect(res.status).toBe('active');
    expect(daysUntil(res.coveredThrough, nowMidDay)).toBe(0);
  });

  it('Path 8: One day past coveredThrough returns "expired"', () => {
    const res = computeMembershipStatus(
      { startDate: '2026-07-11', durationDays: 30, cancelledAt: null },
      [],
      nowMidDay
    );
    // Jul 11 + 29 days = Aug 9 < Aug 10
    expect(formatDate(res.coveredThrough)).toBe('2026-08-09');
    expect(res.status).toBe('expired');
    expect(daysUntil(res.coveredThrough, nowMidDay)).toBe(-1);
  });

  it('Timezone Boundary (Addis Ababa UTC+3): 21:30 UTC on Aug 10 is 00:30 Aug 11 in gym timezone', () => {
    const lateUtc = new Date(Date.UTC(2026, 7, 10, 21, 30, 0));
    expect(today(lateUtc)).toBe('2026-08-11');
    expect(minutesOfDayInGymTz(lateUtc)).toBe(30); // 00:30 local
    expect(addDaysToDate('2026-08-10', 5)).toBe('2026-08-15');
  });
});
