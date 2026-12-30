import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import jwt from 'jsonwebtoken';

// Enforce strict isolation: test fixtures MUST NEVER touch port 3306 / scitech_valley
export function assertIsolatedTestEnv(): void {
  process.env.DB_HOST = '127.0.0.1';
  process.env.DB_PORT = '3307';
  process.env.DB_USER = 'qa_user';
  process.env.DB_PASSWORD = 'qa_pass_3307';
  process.env.DB_NAME = 'mygym_qa_test';
  process.env.JWT_SECRET = 'qa_jwt_secret_1234567890_isolated';
  process.env.JWT_EXPIRES_IN = '8h';
  process.env.CORS_ORIGIN = 'http://127.0.0.1:5174';
  process.env.SMTP_HOST = '';

  if (process.env.DB_PORT !== '3307' || process.env.DB_NAME !== 'mygym_qa_test') {
    throw new Error('SAFETY ABORT: Tests must run exclusively against 127.0.0.1:3307 / mygym_qa_test');
  }
}

export interface QaSeedIds {
  orgAId: number;
  orgBId: number;
  branchA1Id: number;
  branchA2Id: number;
  branchB1Id: number;
  ownerId: number;
  managerId: number;
  recepId: number;
  trainer1Id: number;
  trainer2Id: number;
  guestId: number;
  inactiveStaffId: number;
  ownerBId: number;
  member1Id: number;
  member2Id: number;
  member3Id: number;
  inactiveMemberId: number;
  pkgStdId: number;
  pkgVipId: number;
  pkgPeakId: number;
  promoQa10Id: number;
  promoQaExpId: number;
  promoBranch2Id: number;
  scheduleA1Id: number;
  scheduleCap1Id: number;
  trainerSessionId: number;
  exerciseId: number;
}

export async function resetAndSeedQaDb(): Promise<QaSeedIds> {
  assertIsolatedTestEnv();

  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3307,
    user: 'qa_user',
    password: 'qa_pass_3307',
    database: 'mygym_qa_test',
    multipleStatements: true,
  });

  const tablesToTruncate = [
    'push_tokens',
    'workout_plan_assignment_history',
    'workout_exercise_completions',
    'workout_day_completions',
    'workout_plan_assignments',
    'workout_plan_exercises',
    'workout_plans',
    'messages',
    'conversations',
    'trainer_reviews',
    'leave_requests',
    'staff_attendance',
    'class_bookings',
    'membership_renewal_requests',
    'membership_freeze_requests',
    'membership_freezes',
    'memberships',
    'promo_codes',
    'membership_packages',
    'attendance',
    'branch_reception_shift_staff',
    'branch_reception_shifts',
    'branch_shift_trainers',
    'branch_shifts',
    'body_measurement_records',
    'body_composition_records',
    'session_attendance',
    'trainer_sessions',
    'member_trainer_assignments',
    'trainer_requests',
    'schedules',
    'member_profiles',
    'assessments',
    'medical_allergies',
    'medical_conditions',
    'medical_info',
    'members',
    'trainer_specializations',
    'trainer_certifications',
    'trainer_profiles',
    'staff_permissions',
    'guest_trainer_details',
    'staff_branches',
    'staff',
    'branches',
    'organizations',
  ];
  const deleteSql = [
    'SET FOREIGN_KEY_CHECKS = 0',
    ...tablesToTruncate.map((t) => `DELETE FROM \`${t}\``),
    'SET FOREIGN_KEY_CHECKS = 1',
  ].join('; ');
  await conn.query(deleteSql);

  const pwHash = await bcrypt.hash('QaTest!123', 6);

  // Organizations
  const [orgARes]: any = await conn.query(
    `INSERT INTO organizations (name, currency, timezone, address, phone, email)
     VALUES ('MyGym QA Org', 'ETB', 'Africa/Addis_Ababa', 'Bole QA St', '+251911000001', 'qa@mygym.test')`
  );
  const [orgBRes]: any = await conn.query(
    `INSERT INTO organizations (name, currency, timezone) VALUES ('Rival Gym Org B', 'ETB', 'Africa/Addis_Ababa')`
  );
  const orgAId = orgARes.insertId;
  const orgBId = orgBRes.insertId;

  // Branches
  const [brA1]: any = await conn.query(
    `INSERT INTO branches (organization_id, name, address, phone, opening_time, closing_time, is_active)
     VALUES (?, 'QA Bole Branch', 'Bole', '+251911111111', '06:00:00', '22:00:00', 1)`,
    [orgAId]
  );
  const [brA2]: any = await conn.query(
    `INSERT INTO branches (organization_id, name, address, phone, opening_time, closing_time, is_active)
     VALUES (?, 'QA Piassa Branch', 'Piassa', '+251911111112', '06:00:00', '22:00:00', 1)`,
    [orgAId]
  );
  const [brB1]: any = await conn.query(
    `INSERT INTO branches (organization_id, name, is_active) VALUES (?, 'Org B Main Branch', 1)`,
    [orgBId]
  );
  const branchA1Id = brA1.insertId;
  const branchA2Id = brA2.insertId;
  const branchB1Id = brB1.insertId;

  // Staff
  const insertStaff = async (
    orgId: number,
    email: string,
    first: string,
    last: string,
    role: string,
    branchId: number | null,
    isActive = 1,
    personalEmail: string | null = null,
    qrToken: string | null = null
  ) => {
    const [r]: any = await conn.query(
      `INSERT INTO staff (organization_id, email, personal_email, password_hash, first_name, last_name, phone, role_label, branch_id, must_reset_password, is_active, qr_access_token)
       VALUES (?, ?, ?, ?, ?, ?, '+251900000000', ?, ?, 0, ?, ?)`,
      [orgId, email, personalEmail, pwHash, first, last, role, branchId, isActive, qrToken]
    );
    return r.insertId as number;
  };

  const ownerId = await insertStaff(orgAId, 'qaowner@owner.app', 'QA', 'Owner', 'Owner', null, 1, 'owner.personal@test.local', 'a'.repeat(64));
  const managerId = await insertStaff(orgAId, 'qamanager@manager.app', 'QA', 'Manager', 'Manager', branchA1Id, 1, null, 'b'.repeat(64));
  const recepId = await insertStaff(orgAId, 'qareception@reception.app', 'QA', 'Reception', 'Receptionist', branchA1Id, 1, null, 'c'.repeat(64));
  const trainer1Id = await insertStaff(orgAId, 'qatrainer1@trainer.app', 'QA', 'TrainerOne', 'Trainer', branchA1Id, 1, null, 'd'.repeat(64));
  const trainer2Id = await insertStaff(orgAId, 'qatrainer2@trainer.app', 'QA', 'TrainerTwo', 'Trainer', branchA2Id, 1, null, 'e'.repeat(64));
  const guestId = await insertStaff(orgAId, 'qaguest@guesttrainer.app', 'QA', 'Guest', 'Guest Trainer', branchA1Id, 1);
  const inactiveStaffId = await insertStaff(orgAId, 'qainactive@reception.app', 'QA', 'Inactive', 'Receptionist', branchA1Id, 0);
  const ownerBId = await insertStaff(orgBId, 'qaownerb@owner.app', 'OrgB', 'Owner', 'Owner', null, 1);

  await conn.query(
    `INSERT INTO trainer_profiles (staff_id, about, years_experience, availability_status)
     VALUES (?, 'Certified QA Strength Coach', 5, 'Available'), (?, 'Branch 2 Coach', 3, 'Available')`,
    [trainer1Id, trainer2Id]
  );

  // Members
  const insertMember = async (
    branchId: number,
    email: string,
    first: string,
    last: string,
    phone: string,
    trainerId: number | null,
    status: 'active' | 'inactive' = 'active',
    personalEmail: string | null = null,
    qrToken: string
  ) => {
    const [r]: any = await conn.query(
      `INSERT INTO members (branch_id, first_name, last_name, phone, email, personal_email, password_hash, assigned_trainer_id, status, qr_access_token, qr_access_token_issued_at, registered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
      [branchId, first, last, phone, email, personalEmail, pwHash, trainerId, status, qrToken, recepId]
    );
    const id = r.insertId as number;
    await conn.query(`INSERT INTO member_profiles (member_id) VALUES (?)`, [id]);
    return id;
  };

  const member1Id = await insertMember(branchA1Id, 'qamember1@member.app', 'Abebe', 'MemberOne', '+251911220001', trainer1Id, 'active', 'member1.personal@test.local', '1'.repeat(64));
  const member2Id = await insertMember(branchA2Id, 'qamember2@member.app', 'Alex', 'BranchTwo', '+251911220002', null, 'active', null, '2'.repeat(64));
  const member3Id = await insertMember(branchA1Id, 'qamember3@member.app', 'Alex', 'BranchOne', '+251911220003', trainer1Id, 'active', null, '3'.repeat(64));
  const inactiveMemberId = await insertMember(branchA1Id, 'qainactivemem@member.app', 'Inactive', 'Member', '+251911220004', null, 'inactive', null, '4'.repeat(64));

  await conn.query(
    `INSERT INTO member_trainer_assignments (member_id, trainer_id, assigned_by) VALUES (?, ?, ?), (?, ?, ?)`,
    [member1Id, trainer1Id, recepId, member3Id, trainer1Id, recepId]
  );

  // Sensitive medical info on member1 for leak checks
  const [medRes]: any = await conn.query(
    `INSERT INTO medical_info (member_id, fitness_goals, notes) VALUES (?, 'Lose 5kg', 'Confidential medical note')`,
    [member1Id]
  );
  await conn.query(`INSERT INTO medical_conditions (medical_info_id, condition_name) VALUES (?, 'Mild Asthma')`, [medRes.insertId]);

  // Packages
  const [p1]: any = await conn.query(
    `INSERT INTO membership_packages (branch_id, name, duration_days, price, peak_access, off_peak_access, class_access_level, is_active)
     VALUES (?, 'QA Standard 30d', 30, 2000.00, 1, 1, 'basic', 1)`,
    [branchA1Id]
  );
  const [p2]: any = await conn.query(
    `INSERT INTO membership_packages (branch_id, name, duration_days, price, peak_access, off_peak_access, class_access_level, is_active)
     VALUES (?, 'QA VIP 90d', 90, 5000.00, 1, 1, 'unlimited', 1)`,
    [branchA1Id]
  );
  const [p3]: any = await conn.query(
    `INSERT INTO membership_packages (branch_id, name, duration_days, price, peak_access, off_peak_access, peak_hours, class_access_level, is_active)
     VALUES (?, 'QA Peak Only', 30, 1500.00, 1, 0, ?, 'none', 1)`,
    [branchA1Id, JSON.stringify([{ start_time: '03:00', end_time: '04:00' }])]
  );

  // Promo codes
  const [pr1]: any = await conn.query(
    `INSERT INTO promo_codes (branch_id, code, discount_percent, is_active, expires_at) VALUES (?, 'QA10', 10.00, 1, '2027-12-31')`,
    [branchA1Id]
  );
  const [pr2]: any = await conn.query(
    `INSERT INTO promo_codes (branch_id, code, discount_percent, is_active, expires_at) VALUES (?, 'QAEXP', 10.00, 1, '2025-01-01')`,
    [branchA1Id]
  );
  const [pr3]: any = await conn.query(
    `INSERT INTO promo_codes (branch_id, code, discount_percent, is_active, expires_at) VALUES (?, 'QAB2', 10.00, 1, '2027-12-31')`,
    [branchA2Id]
  );

  // Schedules (2 future days from today)
  const futureDate = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
  const [sch1]: any = await conn.query(
    `INSERT INTO schedules (branch_id, name, trainer, schedule_time, class_date, capacity, status)
     VALUES (?, 'QA HIIT Class', 'QA TrainerOne', '10:00 AM - 11:00 AM', ?, 10, 'Active')`,
    [branchA1Id, futureDate]
  );
  const [sch2]: any = await conn.query(
    `INSERT INTO schedules (branch_id, name, trainer, schedule_time, class_date, capacity, status)
     VALUES (?, 'QA Cap-1 Class', 'QA TrainerOne', '02:00 PM - 03:00 PM', ?, 1, 'Active')`,
    [branchA1Id, futureDate]
  );

  // Private 1-on-1 trainer session for member3Id ('Alex BranchOne')
  const [tsRes]: any = await conn.query(
    `INSERT INTO trainer_sessions (trainer_id, member_id, session_name, kind, session_date, start_time, end_time, client_name)
     VALUES (?, ?, 'Confidential Rehab Session', 'Personal', ?, '09:00:00', '10:00:00', 'Alex')`,
    [trainer1Id, member3Id, futureDate]
  );

  const [exRows]: any = await conn.query(`SELECT id FROM exercises ORDER BY id ASC LIMIT 1`);
  const exerciseId = exRows[0]?.id ?? 1;

  await conn.end();

  return {
    orgAId,
    orgBId,
    branchA1Id,
    branchA2Id,
    branchB1Id,
    ownerId,
    managerId,
    recepId,
    trainer1Id,
    trainer2Id,
    guestId,
    inactiveStaffId,
    ownerBId,
    member1Id,
    member2Id,
    member3Id,
    inactiveMemberId,
    pkgStdId: p1.insertId,
    pkgVipId: p2.insertId,
    pkgPeakId: p3.insertId,
    promoQa10Id: pr1.insertId,
    promoQaExpId: pr2.insertId,
    promoBranch2Id: pr3.insertId,
    scheduleA1Id: sch1.insertId,
    scheduleCap1Id: sch2.insertId,
    trainerSessionId: tsRes.insertId,
    exerciseId,
  };
}

export function signTestJwt(payload: {
  id: number;
  email: string;
  organizationId: number;
  roleLabel: string;
  branchId?: number | null;
  isMember?: boolean;
}): string {
  return jwt.sign(
    {
      sub: String(payload.id),
      email: payload.email,
      organizationId: payload.organizationId,
      roleLabel: payload.roleLabel,
      branchId: payload.branchId ?? null,
      isMember: payload.isMember ?? false,
    },
    'qa_jwt_secret_1234567890_isolated',
    { expiresIn: '2h' }
  );
}
