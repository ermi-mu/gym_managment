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
import { resetAndSeedQaDb, signTestJwt, type QaSeedIds } from '../integration/qa_fixture';

let ids: QaSeedIds;
let ownerTok: string;
let ownerBTok: string;
let managerTok: string;
let recepTok: string;
let trainer1Tok: string;
let member1Tok: string;
let member2Tok: string;

describe('RBAC, Cross-Branch & Cross-Org IDOR Security Tests', () => {
  beforeAll(async () => {
    ids = await resetAndSeedQaDb();
    ownerTok = signTestJwt({ id: ids.ownerId, email: 'qaowner@owner.app', organizationId: ids.orgAId, roleLabel: 'Owner', branchId: null });
    ownerBTok = signTestJwt({ id: ids.ownerBId, email: 'qaownerb@owner.app', organizationId: ids.orgBId, roleLabel: 'Owner', branchId: null });
    managerTok = signTestJwt({ id: ids.managerId, email: 'qamanager@manager.app', organizationId: ids.orgAId, roleLabel: 'Manager', branchId: ids.branchA1Id });
    recepTok = signTestJwt({ id: ids.recepId, email: 'qareception@reception.app', organizationId: ids.orgAId, roleLabel: 'Receptionist', branchId: ids.branchA1Id });
    trainer1Tok = signTestJwt({ id: ids.trainer1Id, email: 'qatrainer1@trainer.app', organizationId: ids.orgAId, roleLabel: 'Trainer', branchId: ids.branchA1Id });
    member1Tok = signTestJwt({ id: ids.member1Id, email: 'qamember1@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
    member2Tok = signTestJwt({ id: ids.member2Id, email: 'qamember2@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('TC-011: Non-Owner staff blocked from PUT /api/organization and POST /api/branches', async () => {
    const rOrg = await request(app)
      .put('/api/organization')
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ name: 'Hijacked Gym' });
    expect(rOrg.status).toBe(403);

    const rBranch = await request(app)
      .post('/api/branches')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ name: 'Unauthorized Branch' });
    expect(rBranch.status).toBe(403);
  });

  it('TC-013: Manager blocked from creating Manager/Owner or editing another branch staff', async () => {
    const r1 = await request(app)
      .post('/api/staff')
      .set('Authorization', `Bearer ${managerTok}`)
      .send({
        first_name: 'Bad',
        last_name: 'Manager',
        email: 'badmgr@manager.app',
        personal_email: 'badmgr@test.local',
        password: 'Password1',
        role_label: 'Manager',
        branch_id: ids.branchA1Id,
      });
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .patch(`/api/staff/${ids.trainer2Id}`)
      .set('Authorization', `Bearer ${managerTok}`)
      .send({ first_name: 'Hacked' });
    expect(r2.status).toBe(403);
  });

  it('TC-019: Branch-locked Manager (Branch 1) blocked from Branch 2 member body-composition', async () => {
    const res = await request(app)
      .get(`/api/members/${ids.member2Id}/body-composition`)
      .set('Authorization', `Bearer ${managerTok}`);
    expect([403, 404]).toContain(res.status);
  });

  it('TC-020: Org B Owner blocked from Org A member progress-events (IDOR)', async () => {
    const res = await request(app)
      .get(`/api/member-profile/${ids.member1Id}/progress-events`)
      .set('Authorization', `Bearer ${ownerBTok}`);
    expect([403, 404]).toContain(res.status);
  });

  it('TC-023: Manager cross-branch promo deactivation must return 403 AND NOT mutate DB is_active', async () => {
    const res = await request(app)
      .patch(`/api/promo-codes/${ids.promoBranch2Id}/deactivate`)
      .set('Authorization', `Bearer ${managerTok}`);
    expect(res.status).toBe(403);

    const [rows]: any = await pool.query('SELECT is_active FROM promo_codes WHERE id = ?', [ids.promoBranch2Id]);
    expect(rows[0].is_active).toBe(1);
  });

  it('TC-028: Trainer blocked from deleting members or cancelling memberships', async () => {
    const mRes = await request(app)
      .delete(`/api/members/${ids.member2Id}`)
      .set('Authorization', `Bearer ${trainer1Tok}`);
    expect(mRes.status).toBe(403);

    const cRes = await request(app)
      .post(`/api/memberships/${ids.member1Id}/cancel`)
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ reason: 'Unauthorized cancel' });
    expect(cRes.status).toBe(403);
  });

  it('TC-032: Member 2 (Alex BranchTwo) does NOT receive Member 3 (Alex BranchOne) private 1-on-1 session', async () => {
    const res = await request(app)
      .get('/api/class-bookings/sessions')
      .set('Authorization', `Bearer ${member2Tok}`);
    expect(res.status).toBe(200);
    const leaked = (res.body.sessions || []).find((s: any) =>
      String(s.name).includes('Confidential Rehab Session')
    );
    expect(leaked).toBeUndefined();
  });

  it('TC-034: Org B Owner blocked from Org A class attendance roster (IDOR)', async () => {
    const res = await request(app)
      .get(`/api/class-bookings/sessions/${ids.scheduleA1Id}/attendance`)
      .set('Authorization', `Bearer ${ownerBTok}`);
    expect([403, 404]).toContain(res.status);
  });

  it('TC-035: Receptionist blocked from viewing trainer clients medical conditions', async () => {
    const res = await request(app)
      .get(`/api/trainer-requests/trainers/${ids.trainer1Id}/clients`)
      .set('Authorization', `Bearer ${recepTok}`);
    expect(res.status).toBe(403);
  });

  it('TC-038: Non-Trainer staff (Receptionist) rejected from /api/messages/conversations', async () => {
    const res = await request(app)
      .get('/api/messages/conversations')
      .set('Authorization', `Bearer ${recepTok}`);
    expect(res.status).toBe(403);
  });

  it('TC-039: Member 2 cannot delete Member 1 push token; invalid trainer pref returns 400', async () => {
    const reg = await request(app)
      .post('/api/notifications/push-token')
      .set('Authorization', `Bearer ${member1Tok}`)
      .send({ pushToken: 'ExponentPushToken[qa-member1-token]', platform: 'android' });
    expect(reg.status).toBe(200);

    const del = await request(app)
      .delete('/api/notifications/push-token')
      .set('Authorization', `Bearer ${member2Tok}`)
      .send({ pushToken: 'ExponentPushToken[qa-member1-token]' });
    expect([403, 404]).toContain(del.status);

    const pref = await request(app)
      .put('/api/notifications/trainer/preferences')
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ classUpdates: 'invalid_not_boolean' });
    expect(pref.status).toBe(400);
  });
});
