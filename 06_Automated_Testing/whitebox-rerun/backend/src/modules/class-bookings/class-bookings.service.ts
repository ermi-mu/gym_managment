import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../../config/database';
import { computeMembershipStatus, type StatusFreezeInput } from '../memberships/memberships.status';
import type {
  BookResult,
  ClassSession,
  MemberBookingState,
  SessionAttendance,
  SessionAttendee,
} from './class-bookings.types';

/** Maximum number of members that may wait on a single session. */
export const WAITLIST_LIMIT = 15;

/** A booking can no longer be cancelled once the class starts within this window. */
export const CANCELLATION_CUTOFF_MINUTES = 30;

/**
 * Booking and joining the waitlist close this many minutes before start, at
 * which point the roster is final and staff check-in opens. Deliberately the
 * same value as the cancellation cutoff so a session has one "locked" instant.
 */
export const BOOKING_CUTOFF_MINUTES = CANCELLATION_CUTOFF_MINUTES;

/** Domain error carrying the HTTP status the controller should surface. */
export class ClassBookingError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ClassBookingError';
  }
}

/** Format a MySQL DATE as YYYY-MM-DD without the UTC shift toISOString() would cause. */
function formatDateString(dateVal: unknown): string {
  if (dateVal instanceof Date) {
    const y = dateVal.getFullYear();
    const m = String(dateVal.getMonth() + 1).padStart(2, '0');
    const d = String(dateVal.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(dateVal || '');
}

/**
 * Resolve a class's start instant from its date plus the free-text time range.
 *
 * `schedules.schedule_time` is a display string built by the staff Classes page
 * as "6:00 AM – 7:00 AM" (en dash), so the start is the half before the dash.
 * Returns null when the string doesn't match — callers treat an unparseable
 * time as "no known start", which leaves cancellation unrestricted rather than
 * locking a member out of a class we can't place in time.
 */
export function parseSessionStart(classDate: string, scheduleTime: string): Date | null {
  const startPart = scheduleTime.split(/[–—-]/)[0]?.trim() ?? '';
  const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(startPart);
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(classDate);
  if (!timeMatch || !dateMatch) return null;

  const [, rawHour, rawMinute, rawPeriod] = timeMatch;
  const [, year, month, day] = dateMatch;

  let hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (hour < 1 || hour > 12 || minute > 59) return null;

  // 12 AM is midnight (0) and 12 PM is noon (12); every other PM hour adds 12.
  const isPm = (rawPeriod ?? '').toUpperCase() === 'PM';
  if (hour === 12) hour = isPm ? 12 : 0;
  else if (isPm) hour += 12;

  return new Date(Number(year), Number(month) - 1, Number(day), hour, minute, 0, 0);
}

export function parseSessionEnd(classDate: string, scheduleTime: string): Date | null {
  const parts = scheduleTime.split(/[–—-]/);
  const endPart = parts.length >= 2 ? (parts[1]?.trim() ?? '') : '';
  const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(endPart);
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(classDate);
  if (!timeMatch || !dateMatch) {
    const start = parseSessionStart(classDate, scheduleTime);
    return start ? new Date(start.getTime() + 60 * 60 * 1000) : null;
  }

  const [, rawHour, rawMinute, rawPeriod] = timeMatch;
  const [, year, month, day] = dateMatch;

  let hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (hour < 1 || hour > 12 || minute > 59) {
    const start = parseSessionStart(classDate, scheduleTime);
    return start ? new Date(start.getTime() + 60 * 60 * 1000) : null;
  }

  const isPm = (rawPeriod ?? '').toUpperCase() === 'PM';
  if (hour === 12) hour = isPm ? 12 : 0;
  else if (isPm) hour += 12;

  return new Date(Number(year), Number(month) - 1, Number(day), hour, minute, 0, 0);
}

/** True when `start` is inside the no-cancellation window (or already past/started). */
function isWithinCancellationCutoff(start: Date | null, now: Date): boolean {
  if (!start) return false;
  const msUntilStart = start.getTime() - now.getTime();
  return msUntilStart <= CANCELLATION_CUTOFF_MINUTES * 60 * 1000;
}

/**
 * True when `start` is inside the booking-lock window (or already past/started).
 */
function isWithinBookingCutoff(start: Date | null, now: Date): boolean {
  if (!start) return false;
  const msUntilStart = start.getTime() - now.getTime();
  return msUntilStart <= BOOKING_CUTOFF_MINUTES * 60 * 1000;
}

/**
 * Reject booking while the member's membership is frozen.
 *
 * Status is never stored — it is computed from the latest non-cancelled
 * memberships row plus its freeze records, exactly as memberships.status.ts
 * prescribes. Members with no membership on file fall through: booking has
 * never required one, and this guard only enforces the freeze rule.
 * Frozen members still receive notifications — only booking is blocked.
 */
async function assertMembershipNotFrozen(memberId: number): Promise<void> {
  const [membershipRows] = await pool.execute<RowDataPacket[]>(
    `SELECT id,
            DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate,
            duration_days_snapshot AS durationDays
       FROM memberships
      WHERE member_id = ? AND cancelled_at IS NULL
      ORDER BY start_date DESC, id DESC
      LIMIT 1`,
    [memberId]
  );
  const membership = membershipRows[0];
  if (!membership) return;

  const [freezeRows] = await pool.execute<RowDataPacket[]>(
    `SELECT DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate,
            DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate
       FROM membership_freezes
      WHERE membership_id = ?`,
    [Number(membership.id)]
  );
  const freezes: StatusFreezeInput[] = freezeRows.map((row) => ({
    startDate: String(row.startDate),
    endDate: row.endDate === null || row.endDate === undefined ? null : String(row.endDate),
  }));

  const { status } = computeMembershipStatus(
    {
      startDate: String(membership.startDate),
      durationDays: Number(membership.durationDays),
      cancelledAt: null,
    },
    freezes
  );

  if (status === 'frozen') {
    throw new ClassBookingError(403, 'Your membership is currently frozen. You cannot book classes.');
  }
}

/** The branch a member belongs to; sessions are scoped to it. */
async function getMemberBranchId(memberId: number): Promise<number> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT branch_id FROM members WHERE id = ? LIMIT 1',
    [memberId]
  );
  const row = rows[0];
  if (!row) {
    throw new ClassBookingError(404, 'Member not found');
  }
  return Number(row.branch_id);
}

/**
 * Upcoming, non-cancelled classes at the member's branch, each annotated with
 * seat counts and the caller's own booking state.
 *
 * Counts are aggregated in SQL (rather than per-row queries) so the capacity
 * bar reflects other members' bookings the moment the page refetches.
 */
export async function getSessionsForMember(memberId: number): Promise<ClassSession[]> {
  const branchId = await getMemberBranchId(memberId);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT s.id,
            s.name,
            s.trainer,
            s.class_date,
            s.schedule_time,
            s.capacity,
            s.image_urls,
            b.name AS branch_name,
            COALESCE(counts.booked_count, 0)    AS booked_count,
            COALESCE(counts.waitlist_count, 0)  AS waitlist_count,
            mine.status                         AS my_status
       FROM schedules s
       INNER JOIN branches b ON b.id = s.branch_id
       INNER JOIN members mem ON mem.id = ?
       LEFT JOIN branches mb ON mb.id = mem.branch_id
       LEFT JOIN (
              SELECT schedule_id,
                     SUM(status IN ('booked', 'attended')) AS booked_count,
                     SUM(status = 'waitlisted')            AS waitlist_count
                FROM class_bookings
               GROUP BY schedule_id
            ) counts ON counts.schedule_id = s.id
       LEFT JOIN class_bookings mine
              ON mine.schedule_id = s.id AND mine.member_id = mem.id
      WHERE (s.branch_id = ? OR s.branch_id = mem.branch_id OR b.organization_id = mb.organization_id)
        AND s.status <> 'Cancelled'
        AND s.class_date >= DATE_SUB(CURDATE(), INTERVAL 60 DAY)
      ORDER BY s.class_date ASC, s.id ASC`,
    [memberId, branchId]
  );

  const now = new Date();

  const groupSessions: ClassSession[] = rows.map((row): ClassSession => {
    const classDate = formatDateString(row.class_date);
    const scheduleTime = String(row.schedule_time ?? '');
    const start = parseSessionStart(classDate, scheduleTime);
    const end = parseSessionEnd(classDate, scheduleTime);

    // A cancelled row means the member currently holds nothing, so the page
    // treats it the same as never having booked.
    const rawStatus = row.my_status === null || row.my_status === undefined
      ? null
      : String(row.my_status);
    const myStatus: MemberBookingState =
      rawStatus === 'booked' || rawStatus === 'waitlisted' || rawStatus === 'attended'
        ? rawStatus
        : 'none';

    const todayStr = formatDateString(now);
    const isPast = classDate < todayStr || (start ? start.getTime() <= now.getTime() : false);

    return {
      id: Number(row.id),
      name: String(row.name),
      trainer: String(row.trainer ?? ''),
      classDate,
      scheduleTime,
      branchName: row.branch_name === null || row.branch_name === undefined
        ? null
        : String(row.branch_name),
      capacity: row.capacity === null || row.capacity === undefined ? null : Number(row.capacity),
      bookedCount: Number(row.booked_count ?? 0),
      waitlistCount: Number(row.waitlist_count ?? 0),
      myStatus,
      startsAt: start ? start.toISOString() : null,
      endsAt: end ? end.toISOString() : null,
      cancellationLocked: isPast || isWithinCancellationCutoff(start, now),
      bookingLocked: isPast || isWithinBookingCutoff(start, now),
      imageUrls: typeof row.image_urls === 'string' ? JSON.parse(row.image_urls) : (row.image_urls || null),
    };
  });

  // Also fetch trainer-scheduled 1-on-1 personal sessions for this member
  const [personalRows] = await pool.execute<RowDataPacket[]>(
    `SELECT ts.id,
            ts.session_name,
            ts.kind,
            DATE_FORMAT(ts.session_date, '%Y-%m-%d') AS class_date,
            CONCAT(DATE_FORMAT(ts.start_time, '%h:%i %p'), ' – ', DATE_FORMAT(ts.end_time, '%h:%i %p')) AS schedule_time,
            CONCAT(st.first_name, ' ', st.last_name) AS trainer_name,
            b.name AS branch_name
       FROM trainer_sessions ts
       INNER JOIN staff st ON st.id = ts.trainer_id
       LEFT JOIN branches b ON b.id = st.branch_id
       LEFT JOIN members mem ON mem.id = ?
      WHERE (
              ts.member_id = mem.id
              OR (ts.member_id IS NULL AND ts.client_name IS NOT NULL AND
                LOWER(ts.client_name) = LOWER(CONCAT(mem.first_name, ' ', mem.last_name))
              )
            )
        AND ts.session_date >= DATE_SUB(CURDATE(), INTERVAL 1 DAY)
      ORDER BY ts.session_date ASC, ts.start_time ASC`,
    [memberId]
  );

  const personalSessions: ClassSession[] = personalRows.map((row): ClassSession => {
    const classDate = formatDateString(row.class_date);
    const scheduleTime = String(row.schedule_time ?? '');
    const start = parseSessionStart(classDate, scheduleTime);
    return {
      id: 900000 + Number(row.id),
      name: `${String(row.session_name)} (${String(row.kind || 'Personal')})`,
      trainer: String(row.trainer_name ?? 'Personal Trainer'),
      classDate,
      scheduleTime,
      branchName: row.branch_name ? String(row.branch_name) : null,
      capacity: 1,
      bookedCount: 1,
      waitlistCount: 0,
      myStatus: 'booked',
      startsAt: start ? start.toISOString() : null,
      cancellationLocked: false,
      bookingLocked: true,
    };
  });

  const allSessions = [...groupSessions, ...personalSessions];
  allSessions.sort((a, b) => {
    const keyA = a.startsAt || `${a.classDate}T00:00:00Z`;
    const keyB = b.startsAt || `${b.classDate}T00:00:00Z`;
    return keyA.localeCompare(keyB);
  });

  return allSessions;
}

/** Row shape returned when locking a session for update. */
interface LockedSession extends RowDataPacket {
  id: number;
  branch_id: number;
  capacity: number | null;
  class_date: unknown;
  schedule_time: string;
  status: string;
}

/**
 * Lock the schedule row for the duration of the transaction.
 *
 * Every seat-count decision for a session funnels through this single row lock,
 * so two members booking the last seat concurrently are serialised and the
 * second one correctly falls through to the waitlist instead of overselling.
 */
async function lockSession(
  connection: PoolConnection,
  scheduleId: number,
  branchId: number
): Promise<LockedSession> {
  const [rows] = await connection.execute<LockedSession[]>(
    `SELECT id, branch_id, capacity, class_date, schedule_time, status
       FROM schedules
      WHERE id = ?
      FOR UPDATE`,
    [scheduleId]
  );

  const session = rows[0];
  if (!session) {
    throw new ClassBookingError(404, 'Class not found');
  }
  if (Number(session.branch_id) !== branchId) {
    throw new ClassBookingError(403, 'This class belongs to another branch');
  }
  if (String(session.status) === 'Cancelled') {
    throw new ClassBookingError(409, 'This class has been cancelled');
  }
  return session;
}

/** Seats taken and waitlist depth for a session, read inside the lock. */
async function readCounts(
  connection: PoolConnection,
  scheduleId: number
): Promise<{ bookedCount: number; waitlistCount: number }> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT SUM(status IN ('booked', 'attended')) AS booked_count,
            SUM(status = 'waitlisted')            AS waitlist_count
       FROM class_bookings
      WHERE schedule_id = ?`,
    [scheduleId]
  );
  const row = rows[0];
  return {
    bookedCount: Number(row?.booked_count ?? 0),
    waitlistCount: Number(row?.waitlist_count ?? 0),
  };
}

/**
 * Book a seat, or join the waitlist when the class is full.
 *
 * Capacity, waitlist depth and the write all happen under the session row lock
 * so the limits can't be raced past.
 */
export async function bookSession(memberId: number, scheduleId: number): Promise<BookResult> {
  const branchId = await getMemberBranchId(memberId);
  await assertMembershipNotFrozen(memberId);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const session = await lockSession(connection, scheduleId, branchId);

    // Unlimited classes are walk-in: everyone fits, so there is no booking
    // (and no attendance sheet) to manage.
    if (session.capacity === null) {
      throw new ClassBookingError(409, 'This class has unlimited capacity — just walk in, no booking needed');
    }

    const classDate = formatDateString(session.class_date);
    const start = parseSessionStart(classDate, String(session.schedule_time ?? ''));
    if (start && start.getTime() <= Date.now()) {
      throw new ClassBookingError(409, 'This class has already started');
    }
    // Booking and waitlisting both close before start; from here the roster is
    // final so the staff check-in list can't grow underneath it.
    if (isWithinBookingCutoff(start, new Date())) {
      throw new ClassBookingError(
        409,
        `Booking closes ${BOOKING_CUTOFF_MINUTES} minutes before class start`
      );
    }

    // An existing non-cancelled row means the member already holds something.
    const [existingRows] = await connection.execute<RowDataPacket[]>(
      `SELECT id, status FROM class_bookings
        WHERE member_id = ? AND schedule_id = ? LIMIT 1`,
      [memberId, scheduleId]
    );
    const existing = existingRows[0];
    const existingStatus = existing ? String(existing.status) : null;

    if (existingStatus === 'booked' || existingStatus === 'attended') {
      throw new ClassBookingError(409, 'You have already booked this class');
    }
    if (existingStatus === 'waitlisted') {
      throw new ClassBookingError(409, 'You are already on the waitlist for this class');
    }

    const { bookedCount, waitlistCount } = await readCounts(connection, scheduleId);
    const capacity = session.capacity === null ? null : Number(session.capacity);
    const hasSeat = capacity === null || bookedCount < capacity;

    if (!hasSeat && waitlistCount >= WAITLIST_LIMIT) {
      throw new ClassBookingError(409, 'The waitlist for this class is full');
    }

    const nextStatus: 'booked' | 'waitlisted' = hasSeat ? 'booked' : 'waitlisted';
    // waitlisted_at orders promotions; a confirmed seat clears it.
    const waitlistedAt = nextStatus === 'waitlisted' ? new Date() : null;

    if (existing) {
      // Re-booking after a cancellation reuses the row the UNIQUE key pins.
      await connection.execute<ResultSetHeader>(
        `UPDATE class_bookings
            SET status = ?, waitlisted_at = ?, booked_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
        [nextStatus, waitlistedAt, Number(existing.id)]
      );
    } else {
      await connection.execute<ResultSetHeader>(
        `INSERT INTO class_bookings (schedule_id, member_id, status, waitlisted_at)
         VALUES (?, ?, ?, ?)`,
        [scheduleId, memberId, nextStatus, waitlistedAt]
      );
    }

    await connection.commit();
    return { status: nextStatus };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Cancel the member's booking, promoting the longest-waiting member into the
 * freed seat in the SAME transaction so the seat is never briefly unclaimed.
 *
 * Cancelling a waitlist spot frees no seat, so no promotion runs.
 */
export async function cancelSession(memberId: number, scheduleId: number): Promise<void> {
  const branchId = await getMemberBranchId(memberId);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const session = await lockSession(connection, scheduleId, branchId);

    const [existingRows] = await connection.execute<RowDataPacket[]>(
      `SELECT id, status FROM class_bookings
        WHERE member_id = ? AND schedule_id = ? LIMIT 1`,
      [memberId, scheduleId]
    );
    const existing = existingRows[0];
    const existingStatus = existing ? String(existing.status) : null;

    if (!existing || existingStatus === 'cancelled') {
      throw new ClassBookingError(404, 'You have no booking for this class');
    }
    if (existingStatus === 'attended') {
      throw new ClassBookingError(409, 'This class has already been attended');
    }

    const classDate = formatDateString(session.class_date);
    const start = parseSessionStart(classDate, String(session.schedule_time ?? ''));
    const now = new Date();
    const todayStr = formatDateString(now);

    if (classDate < todayStr || (start && start.getTime() <= now.getTime())) {
      throw new ClassBookingError(409, 'This class has already started or ended');
    }

    if (isWithinCancellationCutoff(start, now)) {
      throw new ClassBookingError(
        409,
        `You cannot cancel within ${CANCELLATION_CUTOFF_MINUTES} minutes of class start`
      );
    }

    const freedSeat = existingStatus === 'booked';

    await connection.execute<ResultSetHeader>(
      `UPDATE class_bookings
          SET status = 'cancelled', waitlisted_at = NULL
        WHERE id = ?`,
      [Number(existing.id)]
    );

    if (freedSeat) {
      // Longest-waiting member first; id breaks ties on identical timestamps.
      const [waitingRows] = await connection.execute<RowDataPacket[]>(
        `SELECT id FROM class_bookings
          WHERE schedule_id = ? AND status = 'waitlisted'
          ORDER BY waitlisted_at ASC, id ASC
          LIMIT 1
          FOR UPDATE`,
        [scheduleId]
      );
      const nextInLine = waitingRows[0];
      if (nextInLine) {
        await connection.execute<ResultSetHeader>(
          `UPDATE class_bookings
              SET status = 'booked', waitlisted_at = NULL
            WHERE id = ?`,
          [Number(nextInLine.id)]
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Staff attendance — read-only roster plus check-in. Neither path touches the
// booking/cancel/waitlist flows above.
// ─────────────────────────────────────────────────────────────────────────────

/** Row shape for a schedule fetched for the staff attendance views. */
interface AttendanceScheduleRow extends RowDataPacket {
  id: number;
  branch_id: number;
  name: string;
  class_date: unknown;
  schedule_time: string;
  capacity: number | null;
  status: string;
}

/**
 * Fetch the schedule for a staff attendance request, enforcing branch scoping:
 * branch-locked staff (Manager/Receptionist carry a branchId) may only view
 * classes at their own branch; org-wide staff (branchId null) see any.
 */
async function getScheduleForStaff(
  scheduleId: number,
  organizationId: number,
  staffBranchId: number | null
): Promise<AttendanceScheduleRow> {
  const [rows] = await pool.execute<AttendanceScheduleRow[]>(
    `SELECT s.id, s.branch_id, s.name, s.class_date, s.schedule_time, s.capacity, s.status
       FROM schedules s
       INNER JOIN branches b ON b.id = s.branch_id
      WHERE s.id = ? AND b.organization_id = ?
      LIMIT 1`,
    [scheduleId, organizationId]
  );
  const schedule = rows[0];
  if (!schedule) {
    throw new ClassBookingError(404, 'Class not found');
  }
  if (staffBranchId !== null && Number(schedule.branch_id) !== staffBranchId) {
    throw new ClassBookingError(403, 'This class belongs to another branch');
  }
  // Unlimited classes take no bookings, so there is no attendance to track.
  if (schedule.capacity === null) {
    throw new ClassBookingError(409, 'Attendance is not tracked for classes with unlimited capacity');
  }
  return schedule;
}

/**
 * The attendance sheet staff see for one class: every member holding a seat
 * (booked or already checked in — never waitlisted/cancelled), plus whether
 * the check-in window is open.
 *
 * Visible at any time; before the booking cutoff it's a read-only roster,
 * from the cutoff onward `checkInOpen` flips and "Mark Present" activates.
 */
export async function getSessionAttendance(
  scheduleId: number,
  organizationId: number,
  staffBranchId: number | null
): Promise<SessionAttendance> {
  const schedule = await getScheduleForStaff(scheduleId, organizationId, staffBranchId);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT cb.id AS booking_id,
            cb.member_id,
            cb.status,
            CONCAT(m.first_name, ' ', m.last_name) AS member_name
       FROM class_bookings cb
       INNER JOIN members m ON m.id = cb.member_id
      WHERE cb.schedule_id = ?
        AND cb.status IN ('booked', 'attended')
      ORDER BY m.first_name ASC, m.last_name ASC, cb.id ASC`,
    [scheduleId]
  );

  const classDate = formatDateString(schedule.class_date);
  const scheduleTime = String(schedule.schedule_time ?? '');
  const start = parseSessionStart(classDate, scheduleTime);

  const attendees = rows.map((row): SessionAttendee => ({
    bookingId: Number(row.booking_id),
    memberId: Number(row.member_id),
    memberName: String(row.member_name ?? ''),
    status: String(row.status) === 'attended' ? 'attended' : 'booked',
  }));

  return {
    scheduleId: Number(schedule.id),
    className: String(schedule.name),
    classDate,
    scheduleTime,
    checkInOpen: isWithinBookingCutoff(start, new Date()),
    attendees,
  };
}

/**
 * Check a booked member in ("Mark Present") by flipping their booking to
 * `attended` — the status 020_class_bookings.sql already reserves for this.
 *
 * Guards, in order: check-in only opens once booking has locked (so the roster
 * is final), and the UPDATE's `status = 'booked'` predicate makes a second
 * click for the same member a no-op surfaced as 409 rather than a re-stamp.
 */
export async function markAttendeePresent(
  scheduleId: number,
  bookingId: number,
  organizationId: number,
  staffBranchId: number | null
): Promise<void> {
  const schedule = await getScheduleForStaff(scheduleId, organizationId, staffBranchId);

  const classDate = formatDateString(schedule.class_date);
  const start = parseSessionStart(classDate, String(schedule.schedule_time ?? ''));
  if (!isWithinBookingCutoff(start, new Date())) {
    throw new ClassBookingError(
      409,
      `Check-in opens ${BOOKING_CUTOFF_MINUTES} minutes before class start`
    );
  }

  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE class_bookings
        SET status = 'attended'
      WHERE id = ? AND schedule_id = ? AND status = 'booked'`,
    [bookingId, scheduleId]
  );

  if (result.affectedRows === 0) {
    // Distinguish "already checked in" from "no such booking" for the toast.
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT status FROM class_bookings WHERE id = ? AND schedule_id = ? LIMIT 1`,
      [bookingId, scheduleId]
    );
    const current = rows[0] ? String(rows[0].status) : null;
    if (current === 'attended') {
      throw new ClassBookingError(409, 'This member is already marked present');
    }
    throw new ClassBookingError(404, 'No active booking found for this member');
  }
}
