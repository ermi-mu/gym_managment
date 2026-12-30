import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import {
  domainForRole,
  isValidLocalPart,
  buildRoleEmail,
  emailMatchesDomain,
  staffEmailMatchesRole,
  roleEmailRule,
} from '../../../backend/src/utils/roleEmail';
import { FixedWindowRateLimiter } from '../../../backend/src/utils/rateLimit';
import { generateQrToken } from '../../../backend/src/utils/qrToken';
import { effectiveBranchId } from '../../../backend/src/middleware/branchScope';

// Set env before importing auth middleware (env.ts validates required env vars on import)
process.env.DB_HOST = process.env.DB_HOST || '127.0.0.1';
process.env.DB_USER = process.env.DB_USER || 'qa_user';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'qa_pass_3307';
process.env.DB_NAME = process.env.DB_NAME || 'mygym_qa_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'qa_jwt_secret_1234567890';

import { requireAuth, requireAnyAuth, requireMemberAuth } from '../../../backend/src/middleware/auth';

describe('Unit Tests: Backend Utils & Middleware (TC-010, TC-007)', () => {
  describe('roleEmail.ts', () => {
    it('maps known roles to expected domains and returns null for unknown', () => {
      expect(domainForRole('Owner')).toBe('owner.app');
      expect(domainForRole('Manager')).toBe('manager.app');
      expect(domainForRole('Trainer')).toBe('trainer.app');
      expect(domainForRole('Guest Trainer')).toBe('guesttrainer.app');
      expect(domainForRole('Receptionist')).toBe('reception.app');
      expect(domainForRole('SuperAdmin')).toBeNull();
    });

    it('validates local parts and builds lowercased role emails', () => {
      expect(isValidLocalPart('abebe.k_1-2')).toBe(true);
      expect(isValidLocalPart('.abebe')).toBe(false);
      expect(isValidLocalPart('abebe@evil')).toBe(false);
      expect(buildRoleEmail('  Abebe.K ', 'trainer.app')).toBe('abebe.k@trainer.app');
    });

    it('checks domain matching and role rules', () => {
      expect(emailMatchesDomain('AB@TRAINER.APP', 'trainer.app')).toBe(true);
      expect(staffEmailMatchesRole('ab@trainer.app', 'Trainer')).toBe(true);
      expect(staffEmailMatchesRole('ab@owner.app', 'Trainer')).toBe(false);
      expect(staffEmailMatchesRole('legacy@fitops.app', 'LegacyAdmin')).toBe(true);
      expect(roleEmailRule('Trainer')).toBe('Trainer emails must end with @trainer.app');
      expect(roleEmailRule('Other')).toBe('Unknown role: Other');
    });
  });

  describe('FixedWindowRateLimiter', () => {
    it('allows up to maxHits within window, blocks excess, and resets after window expires', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-30T10:00:00Z'));

      const limiter = new FixedWindowRateLimiter(3, 60_000);
      expect(limiter.consume('user@example.com')).toBe(true);
      expect(limiter.consume('user@example.com')).toBe(true);
      expect(limiter.consume('user@example.com')).toBe(true);
      expect(limiter.consume('user@example.com')).toBe(false);
      expect(limiter.consume('other@example.com')).toBe(true);

      vi.advanceTimersByTime(60_001);
      expect(limiter.consume('user@example.com')).toBe(true);
      vi.useRealTimers();
    });
  });

  describe('generateQrToken', () => {
    it('issues distinct 64-character hex tokens', () => {
      const t1 = generateQrToken();
      const t2 = generateQrToken();
      expect(t1).toMatch(/^[a-f0-9]{64}$/);
      expect(t2).toMatch(/^[a-f0-9]{64}$/);
      expect(t1).not.toBe(t2);
    });
  });

  describe('effectiveBranchId', () => {
    it('locks branch-scoped staff to token branchId and ignores requestedBranchId', () => {
      expect(effectiveBranchId({ branchId: 2 }, 3)).toBe(2);
    });

    it('allows Owner (branchId null) to filter by valid positive integer or return undefined', () => {
      expect(effectiveBranchId({ branchId: null }, '3')).toBe(3);
      expect(effectiveBranchId({ branchId: null }, '0')).toBeUndefined();
      expect(effectiveBranchId({ branchId: null }, 'abc')).toBeUndefined();
      expect(effectiveBranchId({ branchId: null }, undefined)).toBeUndefined();
    });
  });

  describe('auth middleware (requireAuth, requireAnyAuth, requireMemberAuth)', () => {
    const secret = process.env.JWT_SECRET!;
    const makeRes = () => {
      const res: any = { statusCode: 200, body: null };
      res.status = vi.fn((code: number) => { res.statusCode = code; return res; });
      res.json = vi.fn((payload: any) => { res.body = payload; return res; });
      return res;
    };

    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('rejects missing or invalid Bearer tokens with 401', () => {
      for (const mw of [requireAuth, requireAnyAuth, requireMemberAuth]) {
        const res1 = makeRes();
        const next1 = vi.fn();
        mw({ headers: {} } as any, res1, next1);
        expect(res1.statusCode).toBe(401);
        expect(next1).not.toHaveBeenCalled();

        const res2 = makeRes();
        mw({ headers: { authorization: 'Bearer invalid.jwt.token' } } as any, res2, next1);
        expect(res2.statusCode).toBe(401);
      }
    });

    it('blocks Member JWT on requireAuth and Staff JWT on requireMemberAuth (403)', () => {
      const memberToken = jwt.sign({ sub: '10', email: 'm@member.app', organizationId: 1, roleLabel: 'Member', isMember: true }, secret);
      const staffToken = jwt.sign({ sub: '1', email: 'o@owner.app', organizationId: 1, roleLabel: 'Owner', branchId: null }, secret);

      const resStaff = makeRes();
      const nextStaff = vi.fn();
      requireAuth({ headers: { authorization: `Bearer ${memberToken}` } } as any, resStaff, nextStaff);
      expect(resStaff.statusCode).toBe(403);
      expect(nextStaff).not.toHaveBeenCalled();

      const resMem = makeRes();
      const nextMem = vi.fn();
      requireMemberAuth({ headers: { authorization: `Bearer ${staffToken}` } } as any, resMem, nextMem);
      expect(resMem.statusCode).toBe(403);
      expect(nextMem).not.toHaveBeenCalled();
    });

    it('allows both Staff and Member JWTs on requireAnyAuth and attaches req.authUser', () => {
      const memberToken = jwt.sign({ sub: '10', email: 'm@member.app', organizationId: 1, roleLabel: 'Member', isMember: true }, secret);
      const req: any = { headers: { authorization: `Bearer ${memberToken}` } };
      const res = makeRes();
      const next = vi.fn();
      requireAnyAuth(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(req.authUser).toMatchObject({ id: 10, isMember: true, roleLabel: 'Member' });
    });
  });
});
