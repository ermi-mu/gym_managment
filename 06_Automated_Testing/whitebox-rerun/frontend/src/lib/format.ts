import { GYM_TIMEZONE } from '@/lib/utils';

// ─────────────────────────────────────────────
// Central date/time formatting.
//
// All display formatting funnels through here so every page shows dates the
// same way: consistent Day Month Year ordering (en-GB) and 24h times.
//
// Timezone rules:
// - Date-only strings ('YYYY-MM-DD') are calendar dates — formatted as-is,
//   never shifted by a timezone.
// - Naive datetimes ('YYYY-MM-DD HH:MM[:SS]', the API wire format) display
//   exactly as written.
// - Absolute inputs (Date objects, epoch numbers, zoned ISO strings) are
//   rendered in the gym's timezone (GYM_TIMEZONE).
// ─────────────────────────────────────────────

export type DateInput = Date | string | number;
export type DateStyle = 'short' | 'medium' | 'long';

const LOCALE = 'en-GB'; // Day Month Year ordering

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const NAIVE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/;

const DATE_STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    short: { day: 'numeric', month: 'short' },
    medium: { day: 'numeric', month: 'short', year: 'numeric' },
    long: { day: 'numeric', month: 'long', year: 'numeric' },
};

/**
 * Parse an input into a Date plus the timezone it should be formatted in.
 * Returns null for unparseable input so callers can fall back gracefully.
 */
function resolve(input: DateInput): { date: Date; timeZone: string | undefined } | null {
    if (typeof input === 'string') {
        if (DATE_ONLY.test(input)) {
            // Calendar date: parse as local midnight, format without a zone
            // so the displayed day never shifts.
            const [y, m, d] = input.split('-').map(Number);
            return { date: new Date(y, m - 1, d), timeZone: undefined };
        }
        if (NAIVE_DATETIME.test(input)) {
            // Zone-less wire datetime: display exactly as written.
            const date = new Date(input.replace(' ', 'T'));
            return Number.isNaN(date.getTime()) ? null : { date, timeZone: undefined };
        }
        const date = new Date(input);
        return Number.isNaN(date.getTime()) ? null : { date, timeZone: GYM_TIMEZONE };
    }
    const date = input instanceof Date ? input : new Date(input);
    return Number.isNaN(date.getTime()) ? null : { date, timeZone: GYM_TIMEZONE };
}

/** '5 Jul 2026' (medium, default) / '5 Jul' (short) / '5 July 2026' (long). */
export function formatDate(input: DateInput, style: DateStyle = 'medium'): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    return new Intl.DateTimeFormat(LOCALE, {
        ...DATE_STYLES[style],
        timeZone: resolved.timeZone,
    }).format(resolved.date);
}

/** '07:12' — 24h clock. */
export function formatTime(input: DateInput): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    return new Intl.DateTimeFormat(LOCALE, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: resolved.timeZone,
    }).format(resolved.date);
}

/** '5 Jul 2026, 07:12'. */
export function formatDateTime(input: DateInput): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    return `${formatDate(input)}, ${formatTime(input)}`;
}

/** 'Jul 2026' — month labels (e.g. monthly report buckets). */
export function formatMonthYear(input: DateInput): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    return new Intl.DateTimeFormat(LOCALE, {
        month: 'short',
        year: 'numeric',
        timeZone: resolved.timeZone,
    }).format(resolved.date);
}

/** 'Monday' — weekday name, in the gym's timezone for absolute inputs. */
export function formatWeekday(input: DateInput): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    return new Intl.DateTimeFormat(LOCALE, {
        weekday: 'long',
        timeZone: resolved.timeZone,
    }).format(resolved.date);
}

/** 'YYYY-MM-DD' wire-format date, in the gym's timezone for absolute inputs. */
export function isoDate(input: DateInput = new Date()): string {
    const resolved = resolve(input);
    if (!resolved) return String(input);
    // en-CA yields ISO YYYY-MM-DD ordering.
    return new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: resolved.timeZone,
    }).format(resolved.date);
}
