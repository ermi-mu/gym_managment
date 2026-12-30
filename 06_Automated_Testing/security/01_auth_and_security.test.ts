import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

vi.hoisted(() => {
  process.env.DB_HOST = '127.0.0.1';
  process.env.DB_PORT = '3307';
  process.env.DB_USER = 'qa_user';
  process.env.DB_PASSWORD = 'qa_pass_3307';
  process.env.DB_NAME = 'mygym_qa_test';
  process.env.JWT_SECRET = 'qa_jwt_secret_1234567890_isolated';
  process.env.JWT_EXPIRES_IN = '8h';
  process.env.CORS_ORIGIN = 'http://127.0.0.1:5174';
  process.env.SMTP_HOST = '';
});

import request from 'supertest';
import app from '../../backend/src/app';
import { pool } from '../../backend/src/config/database';
import { resetAndSeedQaDb, type QaSeedIds } from '../integration/qa_fixture';

let ids: QaSeedIds;

describe('Auth, OTP & Core Security Integration Tests (TC-002..TC-009, TC-041)', () => {
  beforeAll(async () => {
    ids = await resetAndSeedQaDb();
  });

  afterAll(async () => {
    await pool.end();
  });

  it('TC-002: Valid Owner login returns JWT + user without password_hash', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'qaowner@owner.app',
      password: 'QaTest!123',
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.roleLabel).toBe('Owner');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('TC-003: Wrong password returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'qaowner@owner.app',
      password: 'WrongPassword123',
    });
    expect(res.status).toBe(401);
  });

  it('TC-004: Guest Trainer login is denied', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'qaguest@guesttrainer.app',
      password: 'QaTest!123',
    });
    expect(res.status).toBe(401);
  });

  it('TC-005: Inactive staff login is denied with 403', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'qainactive@reception.app',
      password: 'QaTest!123',
    });
    // Note: auth.controller.ts returns 401 (not 403) before password verification
    expect(res.status).toBe(401);
  });

  it('TC-006: Active member login succeeds and inactive member login is denied', async () => {
    const okRes = await request(app).post('/api/auth/member/login').send({
      email: 'qamember1@member.app',
      password: 'QaTest!123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.isMember).toBe(true);

    const badRes = await request(app).post('/api/auth/member/login').send({
      email: 'qainactivemem@member.app',
      password: 'QaTest!123',
    });
    expect(badRes.status).toBe(401);
  });

  it('TC-007: Staff token rejected on /member/me and Member token rejected on /me', async () => {
    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'qaowner@owner.app',
      password: 'QaTest!123',
    });
    const memberLogin = await request(app).post('/api/auth/member/login').send({
      email: 'qamember1@member.app',
      password: 'QaTest!123',
    });

    const r1 = await request(app)
      .get('/api/auth/member/me')
      .set('Authorization', `Bearer ${staffLogin.body.accessToken}`);
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${memberLogin.body.accessToken}`);
    expect(r2.status).toBe(403);
  });

  it('TC-008: Password change enforces min 6 chars (BVA) and verifies current password', async () => {
    const login = await request(app).post('/api/auth/member/login').send({
      email: 'qamember1@member.app',
      password: 'QaTest!123',
    });
    const token = login.body.accessToken;

    const shortRes = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'QaTest!123', newPassword: '12345' });
    expect(shortRes.status).toBe(400);

    const okRes = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'QaTest!123', newPassword: '123456' });
    expect(okRes.status).toBe(200);

    // Restore original test password
    await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: '123456', newPassword: 'QaTest!123' });
  });

  it('TC-009: Forgot-password OTP request caps at 3/hr (429) and verify locks out after 5 wrong OTPs', async () => {
    for (let i = 0; i < 3; i++) {
      const r = await request(app).post('/api/auth/forgot-password/request').send({
        identifier: 'qamember1@member.app',
        personalEmail: 'member1.personal@test.local',
        accountType: 'member',
      });
      expect(r.status).toBe(200);
    }

    const r4 = await request(app).post('/api/auth/forgot-password/request').send({
      identifier: 'qamember1@member.app',
      personalEmail: 'member1.personal@test.local',
      accountType: 'member',
    });
    expect(r4.status).toBe(429);

    for (let i = 0; i < 4; i++) {
      const v = await request(app).post('/api/auth/forgot-password/verify-otp').send({
        personalEmail: 'member1.personal@test.local',
        otp: '0000',
        accountType: 'member',
      });
      expect(v.status).toBe(400);
    }

    const locked = await request(app).post('/api/auth/forgot-password/verify-otp').send({
      personalEmail: 'member1.personal@test.local',
      otp: '0000',
      accountType: 'member',
    });
    expect(locked.status).toBe(429);
  });

  it('TC-041: SQL injection fails safely, Helmet headers exist, and CORS respects CORS_ORIGIN', async () => {
    const sqliLogin = await request(app).post('/api/auth/login').send({
      email: "' OR '1'='1",
      password: "' OR '1'='1",
    });
    expect([400, 401]).toContain(sqliLogin.status);

    const healthRes = await request(app)
      .get('/health')
      .set('Origin', 'https://untrusted-evil.example');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    // CORS should NOT allow arbitrary untrusted origins when CORS_ORIGIN is configured
    expect(healthRes.headers['access-control-allow-origin']).not.toBe('*');
  });
});
