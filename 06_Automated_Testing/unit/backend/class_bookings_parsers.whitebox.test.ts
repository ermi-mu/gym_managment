import { describe, it, expect } from 'vitest';
import {
  parseSessionStart,
  parseSessionEnd,
} from '../../../backend/src/modules/class-bookings/class-bookings.service';

describe('White-Box CFG Tests: parseSessionStart & parseSessionEnd (TC-031)', () => {
  describe('parseSessionStart', () => {
    it('parses standard AM and PM range strings', () => {
      const am = parseSessionStart('2026-09-15', '09:30 AM – 10:30 AM');
      expect(am?.getFullYear()).toBe(2026);
      expect(am?.getMonth()).toBe(8);
      expect(am?.getDate()).toBe(15);
      expect(am?.getHours()).toBe(9);
      expect(am?.getMinutes()).toBe(30);

      const pm = parseSessionStart('2026-09-15', '06:15 PM - 07:15 PM');
      expect(pm?.getHours()).toBe(18);
      expect(pm?.getMinutes()).toBe(15);
    });

    it('handles 12 AM (midnight = 0) and 12 PM (noon = 12)', () => {
      const midnight = parseSessionStart('2026-09-15', '12:00 AM - 01:00 AM');
      expect(midnight?.getHours()).toBe(0);

      const noon = parseSessionStart('2026-09-15', '12:45 PM - 01:45 PM');
      expect(noon?.getHours()).toBe(12);
      expect(noon?.getMinutes()).toBe(45);
    });

    it('returns null on malformed date, malformed time, or out-of-range hour/minute', () => {
      expect(parseSessionStart('invalid-date', '09:00 AM')).toBeNull();
      expect(parseSessionStart('2026-09-15', '09:00')).toBeNull(); // missing AM/PM
      expect(parseSessionStart('2026-09-15', '00:30 AM')).toBeNull(); // hour < 1
      expect(parseSessionStart('2026-09-15', '13:00 PM')).toBeNull(); // hour > 12
      expect(parseSessionStart('2026-09-15', '09:60 AM')).toBeNull(); // minute > 59
    });
  });

  describe('parseSessionEnd', () => {
    it('parses explicit end time across AM/PM and 12 AM/PM boundaries', () => {
      const endPm = parseSessionEnd('2026-09-15', '11:00 AM – 12:30 PM');
      expect(endPm?.getHours()).toBe(12);
      expect(endPm?.getMinutes()).toBe(30);

      const endMidnight = parseSessionEnd('2026-09-15', '11:00 PM - 12:00 AM');
      expect(endMidnight?.getHours()).toBe(0);

      const endLate = parseSessionEnd('2026-09-15', '05:00 PM — 06:45 PM');
      expect(endLate?.getHours()).toBe(18);
      expect(endLate?.getMinutes()).toBe(45);
    });

    it('falls back to start + 1 hour when no explicit valid end time exists', () => {
      const singleTime = parseSessionEnd('2026-09-15', '08:30 AM');
      expect(singleTime?.getHours()).toBe(9);
      expect(singleTime?.getMinutes()).toBe(30);

      const invalidEnd = parseSessionEnd('2026-09-15', '08:30 AM - TBD');
      expect(invalidEnd?.getHours()).toBe(9);
      expect(invalidEnd?.getMinutes()).toBe(30);
    });

    it('returns null when neither start nor end can be parsed or bounds invalid', () => {
      expect(parseSessionEnd('2026-09-15', 'Morning')).toBeNull();
      expect(parseSessionEnd('2026-09-15', '09:00 AM - 13:00 PM')).toEqual(
        new Date(2026, 8, 15, 10, 0, 0, 0)
      ); // falls back to start + 1h
      expect(parseSessionEnd('2026-09-15', '13:00 AM - 14:00 PM')).toBeNull();
    });
  });
});
