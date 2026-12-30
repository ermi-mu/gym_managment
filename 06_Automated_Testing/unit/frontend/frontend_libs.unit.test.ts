import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  canAccess,
  getAllowedRoutes,
  canSeeBranchSwitcher,
  canViewTrainerPerformance,
} from '../../../frontend/src/lib/permissions';
import {
  membershipStatusLabel,
  daysUntilExpiry,
  isRenewalEligible,
  formatTime12h,
  accessLabel,
  formatPrice,
  formatDuration,
  packageGroup,
} from '../../../frontend/src/lib/membership';
import { formatDate, formatTime, isoDate } from '../../../frontend/src/lib/format';
import {
  ApiError,
  getErrorMessage,
  reportUnauthorized,
  resetSessionExpiredFlag,
  SESSION_EXPIRED_EVENT,
} from '../../../frontend/src/lib/apiError';
import {
  saveCachedWorkoutPlan,
  getCachedWorkoutPlan,
  enqueueOfflineAction,
  getPendingOfflineActions,
  clearPendingOfflineActions,
} from '../../../frontend/src/lib/offlineWorkoutStorage';
import axios, { AxiosError } from '../../../frontend/node_modules/axios';

describe('Frontend Lib Unit Tests (TC-042)', () => {
  describe('permissions.ts', () => {
    it('enforces exact RBAC route access per role and fails closed for Guest Trainer / unknown', () => {
      expect(canAccess('Owner', '/branches')).toBe(true);
      expect(canAccess('Owner', '/analytics')).toBe(true);
      expect(canAccess('Manager', '/staff')).toBe(true);
      expect(canAccess('Manager', '/branches')).toBe(false);
      expect(canAccess('Receptionist', '/memberships')).toBe(true);
      expect(canAccess('Receptionist', '/browse-trainers/performance')).toBe(false);
      expect(canAccess('Trainer', '/attendance')).toBe(true);
      expect(canAccess('Trainer', '/billing')).toBe(false);
      expect(canAccess('Guest Trainer', '/dashboard')).toBe(false);
      expect(canAccess(undefined, '/dashboard')).toBe(false);
      expect(canAccess('Unknown', '/dashboard')).toBe(false);

      expect(getAllowedRoutes('Guest Trainer')).toEqual([]);
      expect(canSeeBranchSwitcher('Owner')).toBe(true);
      expect(canSeeBranchSwitcher('Manager')).toBe(false);
      expect(canViewTrainerPerformance('Manager')).toBe(true);
      expect(canViewTrainerPerformance('Receptionist')).toBe(false);
    });
  });

  describe('membership.ts', () => {
    it('computes renewal eligibility within 7 days or expired', () => {
      const now = new Date(2026, 7, 10, 12, 0, 0); // 2026-08-10
      expect(isRenewalEligible(null, now)).toBe(false);
      expect(isRenewalEligible({ status: 'expired', expiry_date: '2026-08-01' }, now)).toBe(true);
      expect(isRenewalEligible({ status: 'frozen', expiry_date: '2026-08-12' }, now)).toBe(false);
      expect(daysUntilExpiry('2026-08-17', now)).toBe(7);
      expect(isRenewalEligible({ status: 'active', expiry_date: '2026-08-17' }, now)).toBe(true);
      expect(isRenewalEligible({ status: 'active', expiry_date: '2026-08-18' }, now)).toBe(false);
    });

    it('formats labels, times, access windows, prices, durations, and package groups', () => {
      expect(membershipStatusLabel('none')).toBe('No membership');
      expect(membershipStatusLabel('active')).toBe('Active');
      expect(formatTime12h('00:05')).toBe('12:05 AM');
      expect(formatTime12h('17:30')).toBe('5:30 PM');
      expect(accessLabel({ peak_access: true })).toBe('All hours');
      expect(
        accessLabel({
          peak_access: false,
          peak_hours: [{ start_time: '09:00', end_time: '12:00' }],
        })
      ).toBe('Off-Peak (outside 9:00 AM–12:00 PM)');
      expect(formatPrice(1499)).toBe('Br 1,499');
      expect(formatDuration(90)).toBe('90 days (3 Months)');
      expect(formatDuration(14)).toBe('14 days');
      expect(packageGroup(1)).toBe('Day Pass');
      expect(packageGroup(7)).toBe('Weekly');
      expect(packageGroup(30)).toBe('Monthly');
      expect(packageGroup(90)).toBe('Quarterly');
      expect(packageGroup(180)).toBe('Semi-Annual');
      expect(packageGroup(365)).toBe('Annual');
    });
  });

  describe('format.ts', () => {
    it('formats date-only strings without timezone shift and renders invalid input safely', () => {
      expect(formatDate('2026-07-05')).toBe('5 Jul 2026');
      expect(formatDate('2026-07-05', 'short')).toBe('5 Jul');
      expect(formatTime('2026-07-05 07:12:00')).toBe('07:12');
      expect(isoDate(new Date(Date.UTC(2026, 6, 5, 22, 0, 0)))).toBe('2026-07-06'); // +03:00 gym tz
      expect(formatDate('not-a-date')).toBe('not-a-date');
    });
  });

  describe('apiError.ts', () => {
    beforeEach(() => {
      localStorage.clear();
      resetSessionExpiredFlag();
    });

    it('maps ApiError, AxiosError, and network errors to user-friendly strings', () => {
      expect(getErrorMessage(new ApiError('Unauthorized', 401))).toContain('session has expired');
      expect(getErrorMessage(new ApiError('Invalid credentials', 401))).toBe('Invalid credentials');
      expect(getErrorMessage(new ApiError('DB boom', 500))).toContain('Something went wrong on our side');

      const axErr = new AxiosError('Network Error');
      expect(getErrorMessage(axErr)).toContain("Can't reach the server");
      expect(axios.isAxiosError(axErr)).toBe(true);
    });

    it('dispatches SESSION_EXPIRED_EVENT once when token exists and endpoint is not login', () => {
      const listener = vi.fn();
      window.addEventListener(SESSION_EXPIRED_EVENT, listener);

      reportUnauthorized('/api/members'); // no token -> ignored
      expect(listener).not.toHaveBeenCalled();

      localStorage.setItem('fitops.accessToken', 'tok');
      reportUnauthorized('/api/auth/login'); // login endpoint -> ignored
      expect(listener).not.toHaveBeenCalled();

      reportUnauthorized('/api/members');
      reportUnauthorized('/api/members'); // second call suppressed
      expect(listener).toHaveBeenCalledTimes(1);

      window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
    });
  });

  describe('offlineWorkoutStorage.ts', () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it('caches workout plans and manages offline action queue per user', () => {
      const plan: any = { id: 10, name: 'PPL', days: {} };
      saveCachedWorkoutPlan(7, plan);
      expect(getCachedWorkoutPlan(7)).toEqual(plan);

      enqueueOfflineAction(7, { type: 'MARK_DAY', planId: 10, dayOfWeek: 'Monday' });
      enqueueOfflineAction(7, { type: 'TOGGLE_EXERCISE', planId: 10, exerciseId: 42 });
      const queue = getPendingOfflineActions(7);
      expect(queue).toHaveLength(2);
      expect(queue[0].type).toBe('MARK_DAY');

      clearPendingOfflineActions(7);
      expect(getPendingOfflineActions(7)).toEqual([]);
    });
  });
});
