import { chromium } from '../frontend/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';

const API = 'http://127.0.0.1:4001';
const FE = 'http://127.0.0.1:5174';
const BB_DIR = '/home/ermi/gym_managment/04_Black_Box_Testing';
const BB_SHOTS = path.join(BB_DIR, 'screenshots');
const MANUAL_SHOTS = '/home/ermi/gym_managment/07_Manual_Testing/screenshots';
fs.mkdirSync(BB_SHOTS, { recursive: true });
fs.mkdirSync(MANUAL_SHOTS, { recursive: true });

const records = [];
function logCase(id, technique, moduleName, inputSummary, expected, actual, status) {
  records.push({ id, technique, moduleName, inputSummary, expected, actual, status });
  console.log(`[${status}] ${id} (${technique}) — ${moduleName}: ${actual}`);
}

async function apiReq(method, p, token = null, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${p}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json };
}

async function run() {
  // Login tokens & dynamic IDs
  const ownerTok = (await apiReq('POST', '/api/auth/login', null, { email: 'qaowner@owner.app', password: 'QaTest!123' })).body.accessToken;
  const recepTok = (await apiReq('POST', '/api/auth/login', null, { email: 'qareception@reception.app', password: 'QaTest!123' })).body.accessToken;
  const member1Tok = (await apiReq('POST', '/api/auth/member/login', null, { email: 'qamember1@member.app', password: 'QaTest!123' })).body.accessToken;
  const branchesList = (await apiReq('GET', '/api/branches', ownerTok)).body;
  const branchA1Id = branchesList.find((b) => b.name === 'QA Bole Branch').id;
  const staffList = (await apiReq('GET', '/api/staff', ownerTok)).body;
  const trainer1Id = staffList.find((s) => s.email === 'qatrainer1@trainer.app').id;

  // 1. Equivalence Partitioning: Auth Login & Promo Code Validation
  const epEmpty = await apiReq('POST', '/api/auth/login', null, { email: '', password: '' });
  logCase('BB-EP-01', 'Equivalence Partitioning', 'Auth', 'Empty email & password', '400 Bad Request', `HTTP ${epEmpty.status}: ${epEmpty.body?.message}`, epEmpty.status === 400 ? 'PASS' : 'FAIL');

  const epInvalidFmt = await apiReq('POST', '/api/members', recepTok, { first_name: 'Test', phone: '+251911009999', email: 'bad@gmail.com', gender: 'Male', branch_id: branchA1Id });
  logCase('BB-EP-02', 'Equivalence Partitioning', 'Members', 'Invalid email domain (bad@gmail.com)', '400 domain tag error', `HTTP ${epInvalidFmt.status}: ${epInvalidFmt.body?.message}`, epInvalidFmt.status === 400 ? 'PASS' : 'FAIL');

  const epPromoValid = await apiReq('GET', `/api/promo-codes/validate/QA10?branchId=${branchA1Id}`, recepTok);
  logCase('BB-EP-03', 'Equivalence Partitioning', 'Promo Codes', 'Valid active promo QA10', '200 valid discount', `HTTP ${epPromoValid.status}: discount=${epPromoValid.body?.discount_percent}`, epPromoValid.status === 200 ? 'PASS' : 'FAIL');

  // 2. Boundary Value Analysis: Promo Discount %, Freeze Days, Rating, Message Length
  const bvaPromoMinBad = await apiReq('POST', '/api/promo-codes', ownerTok, { branch_id: branchA1Id, code: 'BBZERO', discount_percent: 0 });
  const bvaPromoMinOk = await apiReq('POST', '/api/promo-codes', ownerTok, { branch_id: branchA1Id, code: 'BBMIN01', discount_percent: 0.01 });
  const bvaPromoMaxOk = await apiReq('POST', '/api/promo-codes', ownerTok, { branch_id: branchA1Id, code: 'BBMAX15', discount_percent: 15 });
  const bvaPromoMaxBad = await apiReq('POST', '/api/promo-codes', ownerTok, { branch_id: branchA1Id, code: 'BBOVER15', discount_percent: 15.01 });
  logCase('BB-BVA-01', 'Boundary Value Analysis', 'Promo Codes', 'discount_percent: 0, 0.01, 15, 15.01', '400, 201, 201, 400', `${bvaPromoMinBad.status}, ${bvaPromoMinOk.status}, ${bvaPromoMaxOk.status}, ${bvaPromoMaxBad.status}`,
    bvaPromoMinBad.status === 400 && bvaPromoMinOk.status === 201 && bvaPromoMaxOk.status === 201 && bvaPromoMaxBad.status === 400 ? 'PASS' : 'FAIL');

  // Message length BVA (0, 2000, 2001)
  const convRes = await apiReq('POST', '/api/messages/conversations', member1Tok, { trainerId: trainer1Id });
  if (convRes.status === 200 || convRes.status === 201) {
    const cid = convRes.body.conversation?.id || convRes.body.id;
    const msgEmpty = await apiReq('POST', `/api/messages/conversations/${cid}/messages`, member1Tok, { body: '' });
    const msg2000 = await apiReq('POST', `/api/messages/conversations/${cid}/messages`, member1Tok, { body: 'A'.repeat(2000) });
    const msg2001 = await apiReq('POST', `/api/messages/conversations/${cid}/messages`, member1Tok, { body: 'A'.repeat(2001) });
    logCase('BB-BVA-02', 'Boundary Value Analysis', 'Messages', 'body length: 0, 2000, 2001 chars', '400, 201, 400', `${msgEmpty.status}, ${msg2000.status}, ${msg2001.status}`,
      msgEmpty.status === 400 && msg2000.status === 201 && msg2001.status === 400 ? 'PASS' : 'FAIL');
  } else {
    logCase('BB-BVA-02', 'Boundary Value Analysis', 'Messages', 'Create conversation', '200/201', `HTTP ${convRes.status}: ${JSON.stringify(convRes.body)}`, 'FAIL');
  }

  // 3. Decision Table Testing: QR Peak-Hours Access
  const membersList = await apiReq('GET', '/api/members', recepTok);
  const m2 = membersList.body.find((m) => m.email === 'qamember2@member.app');
  const pkgs = await apiReq('GET', `/api/packages?branchId=${branchA1Id}`, ownerTok);
  const peakPkg = pkgs.body.find((p) => p.name === 'QA Peak Only');
  if (m2 && peakPkg) {
    const crossAssign = await apiReq('POST', `/api/memberships/${m2.id}`, recepTok, { package_id: peakPkg.id, payment_method: 'cash' });
    logCase('BB-DT-01', 'Decision Table', 'Memberships (Branch Lock)', 'Receptionist (Branch 1) assigns Branch 1 pkg to Branch 2 member', '404/403 branch scope block', `HTTP ${crossAssign.status}: ${crossAssign.body?.message}`, [403, 404].includes(crossAssign.status) ? 'PASS' : 'FAIL');
  }

  // 4. Error Guessing: Duplicate phone, negative payment correction, invalid ID
  const dupPhone = await apiReq('POST', '/api/members', recepTok, { first_name: 'DupPhone', phone: '+251911220001', email: 'unique99@member.app', gender: 'Female', branch_id: branchA1Id });
  logCase('BB-EG-01', 'Error Guessing', 'Members', 'Duplicate phone +251911220001', '409 Conflict', `HTTP ${dupPhone.status}: ${dupPhone.body?.message}`, dupPhone.status === 409 ? 'PASS' : 'FAIL');

  const badId = await apiReq('GET', '/api/members/abc', recepTok);
  logCase('BB-EG-02', 'Error Guessing', 'Members', 'Non-numeric memberId "abc"', '400 Bad Request', `HTTP ${badId.status}: ${badId.body?.message}`, badId.status === 400 ? 'PASS' : 'FAIL');

  // 5. Browser Black-Box & Manual UI Screenshots (Login error, Branches Add vs Edit, Member Classes, Member Workout, Mobile)
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    // Negative Login UI test
    await page.goto(`${FE}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"], input[name="email"]', 'qaowner@owner.app');
    await page.fill('input[type="password"]', 'WrongPass!99');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(BB_SHOTS, '01_login_invalid_error.png'), fullPage: true });
    const errText = await page.textContent('body');
    logCase('BB-UC-01', 'Use Case / Negative UI', 'Auth UI', 'Wrong password via /login form', 'Inline/toast error displayed', errText?.includes('Invalid') ? 'Error displayed cleanly' : 'Missing clear error', errText?.includes('Invalid') ? 'PASS' : 'FAIL');

    // Owner -> Branches Add dialog vs Edit dialog phone requirement
    await page.fill('input[type="password"]', 'QaTest!123');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    await page.goto(`${FE}/branches`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(BB_SHOTS, '02_branches_list.png'), fullPage: true });

    // Check Add Branch phone required vs Edit Branch phone required
    const addBtn = page.locator('button', { hasText: /add branch/i }).first();
    await addBtn.click();
    await page.waitForTimeout(300);
    const addPhoneRequired = await page.locator('[role="dialog"] input').evaluateAll((els) => els.some((e) => e.placeholder?.toLowerCase().includes('phone') || e.name === 'phone' ? e.required : false));
    await page.screenshot({ path: path.join(BB_SHOTS, '03_add_branch_dialog.png'), fullPage: true });
    await page.locator('[role="dialog"] button', { hasText: /cancel/i }).click();
    await page.waitForTimeout(300);
    const editBtn = page.locator('button:visible', { hasText: /edit/i }).first();
    let editPhoneRequired = null;
    if ((await editBtn.count()) > 0) {
      await editBtn.click();
      await page.waitForTimeout(300);
      editPhoneRequired = await page.locator('[role="dialog"] input').evaluateAll((els) => {
        const phoneInput = els.find((e) => e.placeholder?.toLowerCase().includes('phone') || e.name === 'phone' || e.type === 'tel');
        return phoneInput ? phoneInput.required : null;
      });
      await page.screenshot({ path: path.join(BB_SHOTS, '04_edit_branch_dialog.png'), fullPage: true });
    }
    logCase('BB-EG-03', 'Error Guessing / UI Consistency', 'Branches UI', 'Compare Add vs Edit Branch Phone required', 'Consistent required validation', `addPhoneReq=${addPhoneRequired}, editPhoneReq=${editPhoneRequired}`, addPhoneRequired === editPhoneRequired ? 'PASS' : 'FAIL');
    await ctx.close();

    // Member Manual Screenshots (Classes, Workout, Mobile Home)
    const mCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const mPage = await mCtx.newPage();
    await mPage.goto(`${FE}/member-login`, { waitUntil: 'networkidle' });
    await mPage.fill('input[type="email"], input[name="email"]', 'qamember1@member.app');
    await mPage.fill('input[type="password"]', 'QaTest!123');
    await mPage.click('button[type="submit"]');
    await mPage.waitForURL('**/member-home', { timeout: 10000 });
    await mPage.waitForTimeout(500);
    await mPage.goto(`${FE}/member/classes`, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(500);
    await mPage.screenshot({ path: path.join(MANUAL_SHOTS, '04_member_classes.png'), fullPage: true });

    await mPage.goto(`${FE}/member-workout`, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(500);
    await mPage.screenshot({ path: path.join(MANUAL_SHOTS, '05_member_workout.png'), fullPage: true });

    await mPage.setViewportSize({ width: 375, height: 812 });
    await mPage.goto(`${FE}/member-home`, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(500);
    await mPage.screenshot({ path: path.join(MANUAL_SHOTS, '06_member_home_mobile_375.png'), fullPage: true });
    await mCtx.close();
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(BB_DIR, 'black_box_results.json'), JSON.stringify(records, null, 2));
  console.log(`\nBlack-Box Summary: ${records.length} cases, PASS=${records.filter(r=>r.status==='PASS').length}, FAIL=${records.filter(r=>r.status==='FAIL').length}`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
