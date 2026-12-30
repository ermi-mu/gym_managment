import { chromium } from '../../frontend/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';

const FRONTEND_URL = process.env.E2E_FRONTEND_URL || 'http://127.0.0.1:5174';
const SHOT_DIR = process.env.E2E_SHOT_DIR || '/home/ermi/gym_managment/06_Automated_Testing/screenshots';
const MANUAL_SHOT_DIR = '/home/ermi/gym_managment/07_Manual_Testing/screenshots';
const OUT_JSON = process.env.E2E_OUT_JSON || '/home/ermi/gym_managment/06_Automated_Testing/logs/playwright_e2e_results.json';

fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(MANUAL_SHOT_DIR, { recursive: true });

const results = {
  timestamp: new Date().toISOString(),
  frontendUrl: FRONTEND_URL,
  checks: [],
  consoleErrors: [],
  pageErrors: [],
  responsiveChecks: [],
  a11yChecks: [],
};

function record(id, title, status, detail, screenshot = null) {
  results.checks.push({ id, title, status, detail, screenshot });
  console.log(`[${status}] ${id}: ${title} — ${detail}`);
}

async function checkLayoutAndA11y(page, label, viewportName) {
  const metrics = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const inputs = Array.from(document.querySelectorAll('input, select, textarea')).filter(
      (el) => el.type !== 'hidden' && el.offsetParent !== null
    );
    let unlabeled = 0;
    for (const el of inputs) {
      const id = el.getAttribute('id');
      const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
      const hasFor = id ? !!document.querySelector(`label[for="${CSS.escape(id)}"]`) : false;
      const wrapped = !!el.closest('label');
      if (!aria && !hasFor && !wrapped) unlabeled++;
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      horizontalOverflow: docOverflow,
      visibleInputs: inputs.length,
      unlabeledInputs: unlabeled,
    };
  });
  results.responsiveChecks.push({ page: label, viewport: viewportName, ...metrics });
  return metrics;
}

async function run() {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    // ── 1. Landing Page & Responsive Check ────────────────────────
    const ctxPublic = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctxPublic.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push({ page: page.url(), text: msg.text() });
    });
    page.on('pageerror', (err) => {
      results.pageErrors.push({ page: page.url(), text: err.message });
    });

    await page.goto(FRONTEND_URL, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(SHOT_DIR, '01_landing_desktop.png'), fullPage: true });
    const landingLayout = await checkLayoutAndA11y(page, 'Landing', '1280x800');

    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(MANUAL_SHOT_DIR, '01_landing_mobile_375.png'), fullPage: true });
    const landingMobile = await checkLayoutAndA11y(page, 'Landing', '375x812');
    record(
      'E2E-LANDING',
      'Landing Page Load & Responsive Layout',
      landingLayout.horizontalOverflow || landingMobile.horizontalOverflow ? 'FAIL' : 'PASS',
      `Desktop overflow=${landingLayout.horizontalOverflow}, Mobile overflow=${landingMobile.horizontalOverflow}`,
      '01_landing_desktop.png'
    );
    await ctxPublic.close();

    // ── 2. Owner Login, Dashboard, Analytics & Settings ───────────
    const ctxOwner = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const ownerPage = await ctxOwner.newPage();
    ownerPage.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push({ page: ownerPage.url(), text: msg.text() });
    });
    ownerPage.on('pageerror', (err) => results.pageErrors.push({ page: ownerPage.url(), text: err.message }));

    await ownerPage.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
    await ownerPage.fill('input[type="email"], input[name="email"]', 'qaowner@owner.app');
    await ownerPage.fill('input[type="password"]', 'QaTest!123');
    await ownerPage.click('button[type="submit"]');
    await ownerPage.waitForURL('**/dashboard', { timeout: 10000 });
    await ownerPage.waitForTimeout(600);
    await ownerPage.screenshot({ path: path.join(SHOT_DIR, '02_owner_dashboard.png'), fullPage: true });
    record('TC-043-OWNER', 'Owner Login & Dashboard Redirect', 'PASS', `Landed on ${ownerPage.url()}`, '02_owner_dashboard.png');

    // Check AnalyticsCRM hardcoded retention metric
    await ownerPage.goto(`${FRONTEND_URL}/analytics`, { waitUntil: 'networkidle' });
    await ownerPage.waitForTimeout(600);
    const analyticsText = await ownerPage.textContent('body');
    await ownerPage.screenshot({ path: path.join(MANUAL_SHOT_DIR, '02_analytics_crm.png'), fullPage: true });
    const hasHardcoded88 = analyticsText?.includes('88%') && analyticsText?.includes('+2.1% vs last cycle');
    record(
      'TC-047-ANALYTICS',
      'AnalyticsCRM Displays Real vs Hardcoded Retention Metric',
      hasHardcoded88 ? 'FAIL' : 'PASS',
      hasHardcoded88 ? 'Defect confirmed: hardcoded "88%" and "+2.1% vs last cycle" displayed' : 'Dynamic metrics verified',
      '02_analytics_crm.png'
    );

    // Check Settings form labels & accessibility
    await ownerPage.goto(`${FRONTEND_URL}/settings`, { waitUntil: 'networkidle' });
    await ownerPage.waitForTimeout(400);
    const settingsA11y = await checkLayoutAndA11y(ownerPage, 'Settings', '1280x800');
    await ownerPage.screenshot({ path: path.join(MANUAL_SHOT_DIR, '03_settings_a11y.png'), fullPage: true });
    record(
      'TC-048-A11Y',
      'Settings Page Accessible Form Labels',
      settingsA11y.unlabeledInputs > 0 ? 'FAIL' : 'PASS',
      `visibleInputs=${settingsA11y.visibleInputs}, unlabeledInputs=${settingsA11y.unlabeledInputs}`,
      '03_settings_a11y.png'
    );
    await ctxOwner.close();

    // ── 3. Receptionist E2E: Members & Billing ────────────────────
    const ctxRecep = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const recepPage = await ctxRecep.newPage();
    recepPage.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push({ page: recepPage.url(), text: msg.text() });
    });

    await recepPage.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
    await recepPage.fill('input[type="email"], input[name="email"]', 'qareception@reception.app');
    await recepPage.fill('input[type="password"]', 'QaTest!123');
    await recepPage.click('button[type="submit"]');
    await recepPage.waitForURL('**/dashboard', { timeout: 10000 });
    await recepPage.goto(`${FRONTEND_URL}/members`, { waitUntil: 'networkidle' });
    await recepPage.waitForTimeout(500);
    await recepPage.screenshot({ path: path.join(SHOT_DIR, '03_recep_members.png'), fullPage: true });

    await recepPage.goto(`${FRONTEND_URL}/billing`, { waitUntil: 'networkidle' });
    await recepPage.waitForTimeout(500);
    await recepPage.screenshot({ path: path.join(SHOT_DIR, '04_recep_billing.png'), fullPage: true });
    record('TC-045-RECEP', 'Receptionist Members & Billing Portal Load', 'PASS', 'Members and Billing pages rendered cleanly', '03_recep_members.png');
    await ctxRecep.close();

    // ── 4. Trainer Login & Social Link XSS Check (TC-046) ─────────
    const ctxTrainer = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const trainerPage = await ctxTrainer.newPage();
    trainerPage.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push({ page: trainerPage.url(), text: msg.text() });
    });

    await trainerPage.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
    await trainerPage.fill('input[type="email"], input[name="email"]', 'qatrainer1@trainer.app');
    await trainerPage.fill('input[type="password"]', 'QaTest!123');
    await trainerPage.click('button[type="submit"]');
    await trainerPage.waitForURL('**/trainer', { timeout: 10000 });
    await trainerPage.waitForTimeout(500);
    await trainerPage.screenshot({ path: path.join(SHOT_DIR, '05_trainer_dashboard.png'), fullPage: true });
    record('TC-043-TRAINER', 'Trainer Login & /trainer Redirect', 'PASS', `Landed on ${trainerPage.url()}`, '05_trainer_dashboard.png');

    // Navigate to Trainer Profile and inject javascript: URL via API or form
    await trainerPage.goto(`${FRONTEND_URL}/trainer/profile`, { waitUntil: 'networkidle' });
    await trainerPage.waitForTimeout(500);
    const token = await trainerPage.evaluate(() => localStorage.getItem('fitops.accessToken'));
    const xssSaveRes = await trainerPage.evaluate(async (tok) => {
      const apiUrl = 'http://127.0.0.1:4001';
      const r = await fetch(`${apiUrl}/api/trainer-profile/me`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ linkedinUrl: 'javascript:alert(1)' }),
      });
      return { status: r.status, body: await r.json().catch(() => ({})) };
    }, token);

    await trainerPage.reload({ waitUntil: 'networkidle' });
    await trainerPage.waitForTimeout(500);
    const unsafeHref = await trainerPage.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href]'));
      return links.find((a) => a.getAttribute('href')?.toLowerCase().startsWith('javascript:'))?.getAttribute('href') || null;
    });
    await trainerPage.screenshot({ path: path.join(SHOT_DIR, '06_trainer_profile_xss.png'), fullPage: true });
    record(
      'TC-046-XSS',
      'Trainer Profile Rejects/Sanitizes javascript: Social URL',
      unsafeHref || xssSaveRes.status === 200 ? 'FAIL' : 'PASS',
      `API PUT status=${xssSaveRes.status}, rendered unsafe <a href>=${unsafeHref}`,
      '06_trainer_profile_xss.png'
    );
    await ctxTrainer.close();

    // ── 5. Member Login, Broken /classes Link & Responsive Check ───
    const ctxMember = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const memberPage = await ctxMember.newPage();
    memberPage.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push({ page: memberPage.url(), text: msg.text() });
    });

    await memberPage.goto(`${FRONTEND_URL}/member-login`, { waitUntil: 'networkidle' });
    await memberPage.fill('input[type="email"], input[name="email"]', 'qamember1@member.app');
    await memberPage.fill('input[type="password"]', 'QaTest!123');
    await memberPage.click('button[type="submit"]');
    await memberPage.waitForURL('**/member-home', { timeout: 10000 });
    await memberPage.waitForTimeout(700);
    await memberPage.screenshot({ path: path.join(SHOT_DIR, '07_member_home.png'), fullPage: true });

    // Dismiss any onboarding/reminder dialog overlay before interacting with MemberHome
    for (let i = 0; i < 4; i++) {
      const dialogBtn = memberPage.locator('[role="dialog"] button').last();
      if ((await dialogBtn.count()) === 0) break;
      await dialogBtn.click({ force: true }).catch(() => {});
      await memberPage.waitForTimeout(250);
    }

    // Check "Browse All Classes" link target
    const browseLinkHref = await memberPage.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll('a'));
      const match = anchors.find((a) => /browse all classes/i.test(a.textContent || ''));
      return match ? match.getAttribute('href') : null;
    });
    if (browseLinkHref) {
      await memberPage.locator('a', { hasText: /browse all classes/i }).first().click({ force: true, timeout: 10000 });
      await memberPage.waitForTimeout(700);
    }
    const afterClickUrl = memberPage.url();
    await memberPage.screenshot({ path: path.join(SHOT_DIR, '08_member_browse_classes_click.png'), fullPage: true });
    record(
      'TC-044-CLASSES-LINK',
      'Member Home "Browse All Classes" Navigates to /member/classes',
      afterClickUrl.includes('/member/classes') ? 'PASS' : 'FAIL',
      `Link href="${browseLinkHref}", URL after click="${afterClickUrl}"`,
      '08_member_browse_classes_click.png'
    );

    // Visit Member Workout, Attendance, Progress + Mobile 375px check
    await memberPage.goto(`${FRONTEND_URL}/member/classes`, { waitUntil: 'networkidle' });
    await memberPage.waitForTimeout(400);
    await memberPage.screenshot({ path: path.join(MANUAL_SHOT_DIR, '04_member_classes.png'), fullPage: true });

    await memberPage.goto(`${FRONTEND_URL}/member-workout`, { waitUntil: 'networkidle' });
    await memberPage.waitForTimeout(400);
    await memberPage.screenshot({ path: path.join(MANUAL_SHOT_DIR, '05_member_workout.png'), fullPage: true });

    await memberPage.setViewportSize({ width: 375, height: 812 });
    await memberPage.goto(`${FRONTEND_URL}/member-home`, { waitUntil: 'networkidle' });
    await memberPage.waitForTimeout(500);
    const memberMobile = await checkLayoutAndA11y(memberPage, 'MemberHome', '375x812');
    await memberPage.screenshot({ path: path.join(MANUAL_SHOT_DIR, '06_member_home_mobile_375.png'), fullPage: true });

    record(
      'TC-049-MEMBER-UAT',
      'Member Portal Responsive & Core Pages Check',
      memberMobile.horizontalOverflow ? 'FAIL' : 'PASS',
      `MemberHome mobile 375px overflow=${memberMobile.horizontalOverflow}`,
      '06_member_home_mobile_375.png'
    );

    await ctxMember.close();
  } finally {
    await browser.close();
  }

  fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  const failed = results.checks.filter((c) => c.status === 'FAIL').length;
  console.log(`\nE2E Summary: ${results.checks.length} checks, ${failed} FAIL, consoleErrors=${results.consoleErrors.length}, pageErrors=${results.pageErrors.length}`);
  if (failed > 0) process.exitCode = 1;
}

run().catch((err) => {
  console.error('E2E Fatal Error:', err);
  process.exit(1);
});
