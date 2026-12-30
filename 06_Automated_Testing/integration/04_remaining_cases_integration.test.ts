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
import { resetAndSeedQaDb, signTestJwt, type QaSeedIds } from './qa_fixture';

let ids: QaSeedIds;
let ownerTok: string;
let recepTok: string;
let member1Tok: string;
let member2Tok: string;

describe('Remaining Targeted Integration Cases (TC-014, TC-030, TC-035)', () => {
  beforeAll(async () => {
    ids = await resetAndSeedQaDb();
    ownerTok = signTestJwt({ id: ids.ownerId, email: 'qaowner@owner.app', organizationId: ids.orgAId, roleLabel: 'Owner', branchId: null });
    recepTok = signTestJwt({ id: ids.recepId, email: 'qareception@reception.app', organizationId: ids.orgAId, roleLabel: 'Receptionist', branchId: ids.branchA1Id });
    member1Tok = signTestJwt({ id: ids.member1Id, email: 'qamember1@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
    member2Tok = signTestJwt({ id: ids.member2Id, email: 'qamember2@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('TC-014: Deactivating a Trainer unassigns their active clients and reactivating restores account', async () => {
    const deact = await request(app)
      .patch(`/api/staff/${ids.trainer1Id}/status`)
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ active: false });
    expect(deact.status).toBe(200);

    const [rows]: any = await pool.query('SELECT assigned_trainer_id FROM members WHERE id = ?', [ids.member1Id]);
    expect(rows[0].assigned_trainer_id).toBeNull();

    const react = await request(app)
      .patch(`/api/staff/${ids.trainer1Id}/status`)
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ active: true });
    expect(react.status).toBe(200);
  });

  it('TC-030: Off-peak package access verdict denies entry during configured peak hours', async () => {
    // Set pkgPeakId as Off-Peak (peak_access = 0) with peak_hours covering the current Addis Ababa minute
    const nowAddis = new Date(Date.now() + 3 * 3600_000);
    const curMin = nowAddis.getUTCHours() * 60 + nowAddis.getUTCMinutes();
    const startMin = Math.max(0, curMin - 15);
    const endMin = Math.min(23 * 60 + 59, curMin + 15);
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    await pool.query('UPDATE membership_packages SET peak_access = 0, off_peak_access = 1, peak_hours = ? WHERE id = ?', [
      JSON.stringify([{ start_time: fmt(startMin), end_time: fmt(endMin) }]),
      ids.pkgPeakId,
    ]);

    const assign = await request(app)
      .post(`/api/memberships/${ids.member1Id}`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgPeakId, payment_method: 'cash' });
    expect(assign.status).toBe(201);

    const qrRes = await request(app)
      .get('/api/access/me/qr')
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.access.allowed).toBe(false);
    expect(qrRes.body.access.status).toBe('outside_hours');

    const scanRes = await request(app)
      .post('/api/access/scan')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ token: qrRes.body.token, branchId: ids.branchA1Id });
    expect(scanRes.status).toBe(403);
  });

  it('TC-035: Member requests branch trainer, staff approves, and member unassigns trainer', async () => {
    const reqRes = await request(app)
      .post('/api/trainer-requests')
      .set('Authorization', `Bearer ${member2Tok}`)
      .send({ trainerId: ids.trainer2Id });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.id;

    const approve = await request(app)
      .patch(`/api/trainer-requests/${requestId}`)
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ status: 'approved' });
    expect(approve.status).toBe(200);
    expect(approve.body.status).toBe('approved');

    const unassign = await request(app)
      .post('/api/trainer-requests/unassign')
      .set('Authorization', `Bearer ${member2Tok}`);
    expect(unassign.status).toBe(200);

    const [rows]: any = await pool.query('SELECT assigned_trainer_id FROM members WHERE id = ?', [ids.member2Id]);
    expect(rows[0].assigned_trainer_id).toBeNull();
  });
});
