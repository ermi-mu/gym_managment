import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

/** The gym's timezone — all "today"/"now" display logic uses Addis Ababa time. */
export const GYM_TIMEZONE = 'Africa/Addis_Ababa'

/**
 * '1 session' / '2 sessions'. Pass an explicit plural for irregular nouns,
 * e.g. pluralize(2, 'class', 'classes').
 */
export function pluralize(count: number, singular: string, plural?: string): string {
    return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`
}

/** Format a 24h 'HH:MM' string (the API/input wire format) as 12h, e.g. '13:30' → '1:30 PM'. */
export function formatTime12(hhmm: string): string {
    const [h, m] = hhmm.split(':').map(Number)
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm
    const suffix = h < 12 ? 'AM' : 'PM'
    const hour = h % 12 === 0 ? 12 : h % 12
    return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}
