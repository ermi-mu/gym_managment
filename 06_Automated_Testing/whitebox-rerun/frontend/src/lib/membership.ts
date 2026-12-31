/**
 * Membership duration/expiry helpers.
 *
 * Packages store their duration as an INTEGER number of days (e.g. 30, 90, 365).
 * A membership's expiry date is therefore always `start date + duration_days`,
 * and its Active/Expired status is decided by comparing that expiry with today.
 *
 * Example:
 *   startDate = 2026-07-07, durationDays = 30  ->  expiry = 2026-08-06
 */

import type { ClassAccessLevel, PeakHourWindow } from '@/api/packages';
import type { MembershipStatus } from '@/api/memberships';
import { pluralize } from '@/lib/utils';

// ─────────────────────────────────────────────
// Membership status presentation (shared by the member panel pages)
// ─────────────────────────────────────────────

// Dark-theme badge colours mirroring the staff Manage Membership dialog:
// active → lime accent, frozen → blue, expired → red, cancelled/none → muted.
export const MEMBERSHIP_STATUS_STYLES: Record<MembershipStatus | 'none', string> = {
  active: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  frozen: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  expired: 'bg-red-500/20 text-red-400 border-red-500/30',
  cancelled: 'bg-zinc-700 text-zinc-300 border-zinc-600',
  none: 'bg-zinc-700 text-zinc-300 border-zinc-600',
};

export function membershipStatusLabel(status: MembershipStatus | 'none'): string {
  return status === 'none' ? 'No membership' : status.charAt(0).toUpperCase() + status.slice(1);
}

// ─────────────────────────────────────────────
// Renewal CTA eligibility
// ─────────────────────────────────────────────

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Days-before-expiry window in which the renewal CTA is offered (matches backend). */
export const RENEWAL_WINDOW_DAYS = 7;

/** Parse a 'YYYY-MM-DD' string into a local date at midnight (timezone-safe). */
export function parseDay(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from `from` to `to`, counting calendar days only (time ignored). */
export function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / MS_PER_DAY);
}

/** Whole calendar days from now until `expiryDate` ('YYYY-MM-DD'); 0 = expires today. */
export function daysUntilExpiry(expiryDate: string, now: Date = new Date()): number {
  return daysBetween(now, parseDay(expiryDate));
}

/** True when the renewal CTA should show: expired, or active with ≤7 days left. */
export function isRenewalEligible(
  membership: { status: MembershipStatus; expiry_date: string } | null,
  now: Date = new Date()
): boolean {
  if (!membership) return false;
  if (membership.status === 'expired') return true;
  return membership.status === 'active' && daysUntilExpiry(membership.expiry_date, now) <= RENEWAL_WINDOW_DAYS;
}

/** Display labels for the `class_access_level` enum. */
export const CLASS_ACCESS_LABELS: Record<ClassAccessLevel, string> = {
  none: 'None',
  basic: 'Basic',
  unlimited: 'Unlimited',
};

/** 'HH:MM' 24-hour → 12-hour AM/PM, e.g. '17:30' -> '5:30 PM'. */
export function formatTime12h(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Derive a human-readable access label from the access flags and peak windows.
 *
 * The door enforces the package's peak windows on every QR scan: a peak
 * package (peak + off-peak) enters at ALL HOURS, while an off-peak package
 * enters ONLY OUTSIDE the peak windows. No windows defined = no restriction.
 */
export function accessLabel(access: {
  peak_access: boolean;
  peak_hours?: PeakHourWindow[];
}): string {
  const windows = access.peak_hours ?? [];
  const windowsText = windows
    .map((w) => `${formatTime12h(w.start_time)}–${formatTime12h(w.end_time)}`)
    .join(', ');

  if (access.peak_access) return 'All hours';
  return windows.length > 0 ? `Off-Peak (outside ${windowsText})` : 'Off-Peak';
}

/** Format a package price in Birr, e.g. 1499 -> "Br 1,499". */
export function formatPrice(price: number): string {
  return `Br ${price.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/** Common month-based durations expressed in days (30 days per month; 12 months = a full 365-day year). */
export const DURATION_OPTIONS: { label: string; days: number }[] = [
  { label: '1 Month', days: 30 },
  { label: '2 Months', days: 60 },
  { label: '3 Months', days: 90 },
  { label: '6 Months', days: 180 },
  { label: '12 Months', days: 365 },
];

/** Returns the expiry date for a membership that started on `startDate`. */
export function calculateExpiry(startDate: string | Date, durationDays: number): Date {
  const start = typeof startDate === 'string' ? new Date(startDate) : new Date(startDate.getTime());
  const expiry = new Date(start.getTime());
  expiry.setDate(expiry.getDate() + durationDays);
  return expiry;
}

/** True if the membership has NOT yet reached its expiry date. */
export function isMembershipActive(
  startDate: string | Date,
  durationDays: number,
  now: Date = new Date()
): boolean {
  return now.getTime() < calculateExpiry(startDate, durationDays).getTime();
}

/** Convenience label for UI badges. */
export function membershipStatus(
  startDate: string | Date,
  durationDays: number,
  now: Date = new Date()
): 'Active' | 'Expired' {
  return isMembershipActive(startDate, durationDays, now) ? 'Active' : 'Expired';
}

/** Human-friendly duration label, e.g. 90 -> "90 days (3 Months)". */
export function formatDuration(durationDays: number): string {
  const match = DURATION_OPTIONS.find((option) => option.days === durationDays);
  const days = pluralize(durationDays, 'day');
  return match ? `${days} (${match.label})` : days;
}

// ─────────────────────────────────────────────
// Package groups
// ─────────────────────────────────────────────

/**
 * Packages are classified into display groups purely by their duration — the
 * catalog stores no group column, so the group is always DERIVED, never stored,
 * mirroring how membership status is computed rather than persisted.
 */
export type PackageGroup =
  | 'Day Pass'
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Semi-Annual'
  | 'Annual';

/** Duration thresholds (upper bounds, exclusive) for each group, in ascending order. */
const PACKAGE_GROUP_BUCKETS: { maxDays: number; group: PackageGroup }[] = [
  { maxDays: 7, group: 'Day Pass' },
  { maxDays: 30, group: 'Weekly' },
  { maxDays: 90, group: 'Monthly' },
  { maxDays: 180, group: 'Quarterly' },
  { maxDays: 360, group: 'Semi-Annual' }, // 360 so legacy 360-day annual packages still classify as Annual
];

/** Classify a package into its display group from its duration in days. */
export function packageGroup(durationDays: number): PackageGroup {
  return PACKAGE_GROUP_BUCKETS.find((b) => durationDays < b.maxDays)?.group ?? 'Annual';
}

/** Dark-theme badge colours per group, following MEMBERSHIP_STATUS_STYLES. */
export const PACKAGE_GROUP_STYLES: Record<PackageGroup, string> = {
  'Day Pass': 'bg-zinc-700 text-zinc-300 border-zinc-600',
  Weekly: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  Monthly: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  Quarterly: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Semi-Annual': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  Annual: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
};
