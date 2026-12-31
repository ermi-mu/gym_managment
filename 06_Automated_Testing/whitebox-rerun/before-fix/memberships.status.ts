// DEF-004 put back: no guard for freezes that start in the future.
/**
 * Membership status is NEVER stored — it is always computed at query time from a
 * membership's own dates, its cancellation timestamp, and its freeze records.
 *
 * This is deliberately a pure, DB-free function: renewal/upgrade/downgrade need it
 * now, and the separately-owned freeze/cancel tickets will need the exact same
 * logic later. Keep it here and reuse it — do not re-derive status inline anywhere.
 *
 * Calendar math is done in UTC "date-only" terms (midnight UTC per calendar day)
 * so results never drift with the server's local timezone or DST.
 */

export type MembershipStatus = 'active' | 'expired' | 'frozen' | 'cancelled';

/** The minimal membership fields the status computation depends on. */
export interface StatusMembershipInput {
  /** Ledger start_date as 'YYYY-MM-DD'. */
  startDate: string;
  /** Snapshotted package duration, in days. */
  durationDays: number;
  /** Cancellation timestamp, or null if not cancelled. */
  cancelledAt: string | null;
}

/** A freeze record; an open (ongoing) freeze has endDate === null. */
export interface StatusFreezeInput {
  /** Freeze start_date as 'YYYY-MM-DD'. */
  startDate: string;
  /** Freeze end_date as 'YYYY-MM-DD', or null while the freeze is still open. */
  endDate: string | null;
}

export interface MembershipStatusResult {
  status: MembershipStatus;
  /** Last calendar day the membership is valid (inclusive), after freeze extension. */
  coveredThrough: Date;
  /** The day a back-to-back renewal should start: coveredThrough + 1 day. */
  renewalStart: Date;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Build a UTC midnight Date from calendar components. */
function utcDate(year: number, monthIndex: number, day: number): Date {
  return new Date(Date.UTC(year, monthIndex, day));
}

/** Parse a 'YYYY-MM-DD' string into a UTC midnight Date. */
function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return utcDate(year, month - 1, day);
}

/** Addis Ababa is UTC+3 year-round (no DST), so a fixed offset is safe. */
const GYM_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Reduce a wall-clock `now` to the gym's (Addis Ababa) calendar day at UTC midnight. */
function toCalendarDay(now: Date): Date {
  const local = new Date(now.getTime() + GYM_UTC_OFFSET_MS);
  return utcDate(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
}

/**
 * Minutes elapsed since midnight on the gym's (Addis Ababa) wall clock,
 * e.g. 10:30 local → 630. Used to compare `now` against package time windows.
 */
export function minutesOfDayInGymTz(now: Date): number {
  const local = new Date(now.getTime() + GYM_UTC_OFFSET_MS);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/** Whole-day difference a - b (both UTC midnight). */
function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / MS_PER_DAY);
}

/**
 * Days a single freeze pauses the clock, counted inclusively.
 * A freeze from the 1st through the 10th is 10 paused days. An open freeze is
 * counted as paused from its start through today. Freezes that haven't started
 * yet contribute 0.
 */
function frozenDays(freeze: StatusFreezeInput, today: Date): number {
  const start = parseDate(freeze.startDate);
  const end = freeze.endDate ? parseDate(freeze.endDate) : today;
  const days = diffDays(end, start) + 1;
  return days > 0 ? days : 0;
}

/** A freeze that covers `today` (started on/before today, not yet ended). */
function isActiveFreeze(freeze: StatusFreezeInput, today: Date): boolean {
  const start = parseDate(freeze.startDate);
  if (start.getTime() > today.getTime()) {
    return false;
  }
  if (freeze.endDate === null) {
    return true;
  }
  return parseDate(freeze.endDate).getTime() >= today.getTime();
}

/**
 * Compute a membership's status plus the dates that renewal depends on.
 *
 * Precedence: a cancelled membership is `cancelled` regardless of dates; an
 * ongoing freeze makes it `frozen`; otherwise it is `active` until (and
 * including) its freeze-extended covered-through date, then `expired`.
 */
export function computeMembershipStatus(
  membership: StatusMembershipInput,
  freezes: StatusFreezeInput[],
  now: Date = new Date()
): MembershipStatusResult {
  const today = toCalendarDay(now);
  const start = parseDate(membership.startDate);

  // Frozen days push the covered-through date out so paid-for time is never lost.
  const totalFrozen = freezes.reduce((sum, freeze) => sum + frozenDays(freeze, today), 0);
  const coveredThrough = addDays(start, membership.durationDays - 1 + totalFrozen);
  const renewalStart = addDays(coveredThrough, 1);

  let status: MembershipStatus;
  if (membership.cancelledAt !== null) {
    status = 'cancelled';
  } else if (freezes.some((freeze) => isActiveFreeze(freeze, today))) {
    status = 'frozen';
  } else if (today.getTime() <= coveredThrough.getTime()) {
    status = 'active';
  } else {
    status = 'expired';
  }

  return { status, coveredThrough, renewalStart };
}

/** Whole days from "today" (gym calendar day) until `date`; negative if past. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  return diffDays(date, toCalendarDay(now));
}

/** Format a UTC midnight Date back to 'YYYY-MM-DD' for DATE columns. */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today as 'YYYY-MM-DD' in the same UTC calendar terms used above. */
export function today(now: Date = new Date()): string {
  return formatDate(toCalendarDay(now));
}

/** Add (or subtract) whole days to a 'YYYY-MM-DD' date, returning 'YYYY-MM-DD'. */
export function addDaysToDate(dateStr: string, days: number): string {
  return formatDate(addDays(parseDate(dateStr), days));
}
