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
let managerTok: string;
let recepTok: string;
let trainer1Tok: string;
let member1Tok: string;
let member2Tok: string;

describe('Core Backend Modules Integration, Black-Box & Concurrency Tests', () => {
  beforeAll(async () => {
    ids = await resetAndSeedQaDb();
    ownerTok = signTestJwt({ id: ids.ownerId, email: 'qaowner@owner.app', organizationId: ids.orgAId, roleLabel: 'Owner', branchId: null });
    managerTok = signTestJwt({ id: ids.managerId, email: 'qamanager@manager.app', organizationId: ids.orgAId, roleLabel: 'Manager', branchId: ids.branchA1Id });
    recepTok = signTestJwt({ id: ids.recepId, email: 'qareception@reception.app', organizationId: ids.orgAId, roleLabel: 'Receptionist', branchId: ids.branchA1Id });
    trainer1Tok = signTestJwt({ id: ids.trainer1Id, email: 'qatrainer1@trainer.app', organizationId: ids.orgAId, roleLabel: 'Trainer', branchId: ids.branchA1Id });
    member1Tok = signTestJwt({ id: ids.member1Id, email: 'qamember1@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
    member2Tok = signTestJwt({ id: ids.member2Id, email: 'qamember2@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('TC-012: Branches CRUD validation and status toggle', async () => {
    const emptyRes = await request(app)
      .post('/api/branches')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ name: '' });
    expect(emptyRes.status).toBe(400);

    const createRes = await request(app)
      .post('/api/branches')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ name: 'QA Kazanchis', address: 'Kazanchis', phone: '+251911999999' });
    expect(createRes.status).toBe(201);
    const branchId = createRes.body.id;

    const patchRes = await request(app)
      .patch(`/api/branches/${branchId}/status`)
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ is_active: false });
    expect(patchRes.status).toBe(200);
    expect(Boolean(patchRes.body.is_active)).toBe(false);
  });

  it('TC-015: Shift schedule validateWeek rejects conflicting shifts and accepts valid template', async () => {
    const badRes = await request(app)
      .put('/api/shift-schedule')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({
        branchId: ids.branchA1Id,
        kind: 'trainer',
        shifts: [
          { day: 'Monday', period: 'Morning', startTime: '12:00', endTime: '08:00', trainerIds: [ids.trainer1Id] },
        ],
      });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .put('/api/shift-schedule')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({
        branchId: ids.branchA1Id,
        kind: 'trainer',
        shifts: [
          { day: 'Monday', period: 'Morning', startTime: '06:00', endTime: '12:00', trainerIds: [ids.trainer1Id] },
        ],
      });
    expect(okRes.status).toBe(200);
  });

  it('TC-016: Staff leave request submission & Manager approval', async () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const badDates = await request(app)
      .post('/api/leave-requests')
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ leaveType: 'sick', startDate: '2026-12-30', endDate: '2026-12-28', reason: 'Invalid' });
    expect(badDates.status).toBe(400);

    const okCreate = await request(app)
      .post('/api/leave-requests')
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ leaveType: 'personal', startDate: todayStr, endDate: todayStr, reason: 'QA Leave Test' });
    expect(okCreate.status).toBe(201);
    const leaveId = okCreate.body.id;

    const approve = await request(app)
      .patch(`/api/leave-requests/${leaveId}`)
      .set('Authorization', `Bearer ${managerTok}`)
      .send({ status: 'approved' });
    expect(approve.status).toBe(200);
    expect(approve.body.request.status).toBe('approved');
  });

  it('TC-017 & TC-021: Member registration duplicate 409 & Medical Info CRUD', async () => {
    const dup = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({
        first_name: 'Dup',
        last_name: 'Member',
        phone: '+251911220001',
        email: 'qamember1@member.app',
        gender: 'Male',
        branch_id: ids.branchA1Id,
      });
    expect(dup.status).toBe(409);

    const putMed = await request(app)
      .put('/api/medical/me')
      .set('Authorization', `Bearer ${member1Tok}`)
      .send({
        fitnessGoal: 'Strength',
        trainerNotes: 'Knee recovery',
        medicalConditions: ['Asthma'],
        allergies: ['Peanuts'],
      });
    expect(putMed.status).toBe(200);

    const getMed = await request(app)
      .get('/api/medical/me')
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(getMed.status).toBe(200);
    expect(getMed.body.medicalConditions).toContain('Asthma');
    expect(getMed.body.allergies).toContain('Peanuts');
  });

  it('TC-022 & TC-023 (BVA): Package peakHours overlap & Promo discount % BVA (0, 15, 15.01)', async () => {
    const pkgMgr = await request(app)
      .post('/api/packages')
      .set('Authorization', `Bearer ${managerTok}`)
      .send({ branch_id: ids.branchA1Id, name: 'Mgr Pkg', duration_days: 30, price: 1000 });
    expect(pkgMgr.status).toBe(403);

    const pkgOverlap = await request(app)
      .post('/api/packages')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({
        branch_id: ids.branchA1Id,
        name: 'Overlap Pkg',
        duration_days: 30,
        price: 1000,
        peak_hours: [
          { start_time: '09:00', end_time: '12:00' },
          { start_time: '11:00', end_time: '13:00' },
        ],
      });
    expect(pkgOverlap.status).toBe(400);

    const promoZero = await request(app)
      .post('/api/promo-codes')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ branch_id: ids.branchA1Id, code: 'ZERO0', discount_percent: 0 });
    expect(promoZero.status).toBe(400);

    const promoOver = await request(app)
      .post('/api/promo-codes')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ branch_id: ids.branchA1Id, code: 'OVER16', discount_percent: 15.01 });
    expect(promoOver.status).toBe(400);

    const promoMax = await request(app)
      .post('/api/promo-codes')
      .set('Authorization', `Bearer ${ownerTok}`)
      .send({ branch_id: ids.branchA1Id, code: 'MAX15', discount_percent: 15 });
    expect(promoMax.status).toBe(201);
  });

  it('TC-025, TC-026 & TC-029: Membership assign w/ promo, state transitions (freeze/upgrade/cancel) & QR scan toggle', async () => {
    // Expired promo code should return 4xx (not 500!)
    const expPromo = await request(app)
      .post(`/api/memberships/${ids.member1Id}`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgStdId, payment_method: 'cash', promo_code: 'QAEXP' });
    expect(expPromo.status).toBeGreaterThanOrEqual(400);
    expect(expPromo.status).toBeLessThan(500);

    // Valid assign with QA10
    const assign = await request(app)
      .post(`/api/memberships/${ids.member1Id}`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgStdId, payment_method: 'cash', promo_code: 'QA10' });
    expect(assign.status).toBe(201);
    expect(assign.body.invoice_number).toMatch(/^INV-/);

    // Fetch live QR pass
    const qrRes = await request(app)
      .get('/api/access/me/qr')
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(qrRes.status).toBe(200);
    const qrToken = qrRes.body.token;

    // Scan check-in then check-out
    const scanIn = await request(app)
      .post('/api/access/scan')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ token: qrToken, branchId: ids.branchA1Id });
    expect(scanIn.status).toBe(200);
    expect(scanIn.body.outcome).toBe('checked_in');

    const scanOut = await request(app)
      .post('/api/access/scan')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ token: qrToken, branchId: ids.branchA1Id });
    expect(scanOut.status).toBe(200);
    expect(scanOut.body.outcome).toBe('checked_out');

    // Invalid freeze duration (20 days) -> 400
    const badFreeze = await request(app)
      .post(`/api/memberships/${ids.member1Id}/freeze`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ duration_days: 20, reason: 'Invalid days' });
    expect(badFreeze.status).toBe(400);

    // Valid freeze (15 days)
    const okFreeze = await request(app)
      .post(`/api/memberships/${ids.member1Id}/freeze`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ duration_days: 15, reason: 'Travel' });
    expect([200, 201]).toContain(okFreeze.status);

    // Frozen QR scan must be denied
    const scanFrozen = await request(app)
      .post('/api/access/scan')
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ token: qrToken, branchId: ids.branchA1Id });
    expect(scanFrozen.status).toBe(403);

    // Upgrade while frozen must fail (409)
    const upFrozen = await request(app)
      .post(`/api/memberships/${ids.member1Id}/upgrade`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgVipId, payment_method: 'card' });
    expect(upFrozen.status).toBe(409);

    // Cancel frozen membership
    const cancelRes = await request(app)
      .post(`/api/memberships/${ids.member1Id}/cancel`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ reason: 'Member request' });
    expect(cancelRes.status).toBe(200);
  });

  it('TC-027: Concurrent double-approval of freeze request must allow only 1 approval', async () => {
    // Assign fresh active membership to member3
    const assign3 = await request(app)
      .post(`/api/memberships/${ids.member3Id}`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgStdId, payment_method: 'cash' });
    expect(assign3.status).toBe(201);

    const member3Tok = signTestJwt({ id: ids.member3Id, email: 'qamember3@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
    const reqFreeze = await request(app)
      .post('/api/memberships/me/freeze-request')
      .set('Authorization', `Bearer ${member3Tok}`)
      .send({ duration_days: 15 });
    expect(reqFreeze.status).toBe(201);
    const getFreeze = await request(app)
      .get('/api/memberships/me/freeze-request')
      .set('Authorization', `Bearer ${member3Tok}`);
    expect(getFreeze.status).toBe(200);
    const reqId = getFreeze.body.id;

    // Fire two concurrent approvals
    const [r1, r2] = await Promise.all([
      request(app).post(`/api/memberships/freeze-requests/${reqId}/review`).set('Authorization', `Bearer ${recepTok}`).send({ status: 'approved' }),
      request(app).post(`/api/memberships/freeze-requests/${reqId}/review`).set('Authorization', `Bearer ${recepTok}`).send({ status: 'approved' }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const [freezes]: any = await pool.query('SELECT COUNT(*) AS cnt FROM membership_freezes WHERE membership_id = ?', [assign3.body.id]);
    expect(freezes[0].cnt).toBe(1);
  });

  it('TC-033: Class booking capacity 1, waitlist & auto-promotion on cancel', async () => {
    // Re-assign active membership to member1 and clear member3's freeze from TC-027
    await pool.query('DELETE FROM membership_freezes WHERE membership_id IN (SELECT id FROM memberships WHERE member_id = ?)', [ids.member3Id]);
    await request(app)
      .post(`/api/memberships/${ids.member1Id}`)
      .set('Authorization', `Bearer ${recepTok}`)
      .send({ package_id: ids.pkgStdId, payment_method: 'cash' });

    const b1 = await request(app)
      .post(`/api/class-bookings/sessions/${ids.scheduleCap1Id}/book`)
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(b1.status).toBe(200);
    expect(b1.body.status).toBe('booked');

    const member3Tok = signTestJwt({ id: ids.member3Id, email: 'qamember3@member.app', organizationId: ids.orgAId, roleLabel: 'Member', isMember: true });
    const b3 = await request(app)
      .post(`/api/class-bookings/sessions/${ids.scheduleCap1Id}/book`)
      .set('Authorization', `Bearer ${member3Tok}`);
    expect(b3.status).toBe(200);
    expect(b3.body.status).toBe('waitlisted');

    const c1 = await request(app)
      .delete(`/api/class-bookings/sessions/${ids.scheduleCap1Id}/cancel`)
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(c1.status).toBe(200);

    const [rows]: any = await pool.query(
      'SELECT status FROM class_bookings WHERE schedule_id = ? AND member_id = ?',
      [ids.scheduleCap1Id, ids.member3Id]
    );
    expect(rows[0].status).toBe('booked');
  });

  it('TC-036 & TC-037 & TC-040: Workout plans, Trainer Reviews BVA, and Revenue Report', async () => {
    const createPlan = await request(app)
      .post('/api/workout-plans')
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({
        name: 'QA Strength Split',
        goal: 'Hypertrophy',
        exercises: [{ dayOfWeek: 'Monday', dayLabel: 'Push', exerciseId: ids.exerciseId, sets: 3, reps: '10' }],
      });
    expect(createPlan.status).toBe(201);

    const assignPlan = await request(app)
      .post(`/api/workout-plans/${createPlan.body.plan.id}/assign`)
      .set('Authorization', `Bearer ${trainer1Tok}`)
      .send({ memberIds: [ids.member1Id] });
    expect(assignPlan.status).toBe(201);

    const badWeekOffset = await request(app)
      .get('/api/my-workout-plan?weekOffset=abc')
      .set('Authorization', `Bearer ${member1Tok}`);
    expect(badWeekOffset.status).toBe(400);

    // Trainer Reviews BVA
    const rev0 = await request(app)
      .put(`/api/trainer-reviews/${ids.trainer1Id}`)
      .set('Authorization', `Bearer ${member1Tok}`)
      .send({ rating: 0, comment: 'Too low' });
    expect(rev0.status).toBe(400);

    const rev6 = await request(app)
      .put(`/api/trainer-reviews/${ids.trainer1Id}`)
      .set('Authorization', `Bearer ${member1Tok}`)
      .send({ rating: 6, comment: 'Too high' });
    expect(rev6.status).toBe(400);

    const revUnassigned = await request(app)
      .put(`/api/trainer-reviews/${ids.trainer1Id}`)
      .set('Authorization', `Bearer ${member2Tok}`)
      .send({ rating: 5, comment: 'Not my trainer' });
    expect(revUnassigned.status).toBe(403);

    const rev5 = await request(app)
      .put(`/api/trainer-reviews/${ids.trainer1Id}`)
      .set('Authorization', `Bearer ${member1Tok}`)
      .send({ rating: 5, comment: 'Great coach' });
    expect(rev5.status).toBe(200);

    // Reports
    const repOwner = await request(app)
      .get('/api/memberships/reports/revenue?period=monthly')
      .set('Authorization', `Bearer ${ownerTok}`);
    expect(repOwner.status).toBe(200);

    const repRecep = await request(app)
      .get('/api/memberships/reports/revenue?period=monthly')
      .set('Authorization', `Bearer ${recepTok}`);
    expect(repRecep.status).toBe(403);
  });
});
