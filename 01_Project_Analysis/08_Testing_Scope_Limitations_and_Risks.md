# MyGym – Testing Scope, Limitations & Technical Risks

**Document ID:** QA-PA-006  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## 1. Testing Scope

### In Scope
1. **Backend REST API (`backend/`):** All 26 modules (147 endpoints), middleware (`auth.ts`, `branchScope.ts`), utilities (`roleEmail.ts`, `rateLimit.ts`, `qrToken.ts`, `mailer.ts`), TypeScript compilation (`tsc --noEmit`), dependency security check (`npm audit`), and live API functional/security/performance testing against an isolated test database.
2. **Database Layer (`backend/src/db/`):** All 31 migrations (`001`–`031`), fresh-schema migration verification, constraint/FK/index integrity, and comparison against live `scitech_valley` schema.
3. **Web Frontend (`frontend/`):** Static analysis (`tsc --noEmit`, ESLint), unit tests of pure client utilities (`permissions.ts`, `membership.ts`, `format.ts`, `apiError.ts`, `offlineWorkoutStorage.ts`), automated Playwright E2E + Black-Box + Manual browser testing across Owner, Manager, Receptionist, Trainer, and Member workflows (desktop `1280x800` and mobile `375x812` viewports).
4. **Mobile Application (`mobile/`):** Comprehensive static code & security inspection, navigation/storage/PDF/push logic analysis, and dependency check (`mobile/` code reviewed line-by-line).

### Out of Scope / Not Executed in Host Environment
1. **Live Production Database Mutation:** Existing data in `scitech_valley` must remain untouched. All live integration, E2E, black-box, manual, security, and performance tests will execute against an **isolated QA test MySQL instance** (`127.0.0.1:3307`, schema `mygym_qa_test`) initialized cleanly for QA.
2. **Mobile Native Device Runtime (Android/iOS):** `mobile/node_modules` is not installed (`0` packages) and no Android emulator/physical device/Expo Go runtime is attached; therefore live native mobile execution is marked **Blocked** and documented transparently, while mobile static/security defects are fully logged from source inspection.
3. **External Third-Party Live Integrations:** Cloudinary live upload credentials and Gmail SMTP App Password in `backend/.env` are placeholders (`YOUR_GMAIL_ADDRESS`, etc.). OTP email delivery is verified via the backend's console-mailer fallback, and image upload validation is tested up to Multer middleware boundaries without mutating external cloud buckets.
4. **Destructive Testing Against Production:** Stress/DoS tests are strictly bounded to the isolated local test server (`127.0.0.1:4001`).

---

## 2. Testing Limitations

| Limitation ID | Area | Impact | Mitigation / Handling |
|---|---|---|---|
| **LIM-01** | `scitech_app` MySQL user lacks `CREATE DATABASE` privilege on port `3306` | Cannot create a second test database on the existing `3306` MySQL daemon | Spin up an isolated user-space MySQL 8.0 instance on `127.0.0.1:3307` (`mygym_qa_test`) or document exact isolation |
| **LIM-02** | `mobile/node_modules` not installed & no Android/iOS emulator | Cannot execute `mobile/` Jest/Expo runtime or `mobile` `tsc` | Perform thorough static source & security inspection of `mobile/src/` and mark mobile runtime tests `Blocked` |
| **LIM-03** | Placeholder Cloudinary & SMTP credentials in `.env` | External email inbox delivery and cloud CDN persistence cannot be asserted externally | Verify SMTP fallback logging and Multer file size/type rejection locally |
| **LIM-04** | Dependency audit run completed | All three package trees (`backend`: 15, `frontend`: 40, `mobile`: 34 vulnerabilities) were successfully audited via `npm audit --json` | Findings analyzed in `08_Security_Performance_Testing/` |

---

## 3. Initial Technical Risks Identified During Analysis

1. **CRITICAL — Fresh Migration Failure (`009_schedules.sql:16`):** Invalid SQL column placement breaks fresh DB setup unless patched on the `qa-testing` branch (or documented as a P0 defect first!).
2. **CRITICAL — Live Schema Drift:** `scitech_valley` is missing 3 tables (`guest_trainer_specializations`, `guest_trainer_details`, `membership_freeze_requests`), meaning production/local `scitech_valley` already diverges from repository migrations.
3. **CRITICAL — Broken Access Control Across Multiple Modules:** Missing role checks on `members`, `memberships`, `branches`, `organization`, `trainer-requests`, `messages`, plus write-before-authorize in `promo-codes.controller.ts` and branch/org leaks in `body-records` and `class-bookings`.
4. **HIGH — Financial & Concurrency Race Conditions:** Missing transactions/`FOR UPDATE` locks on `reviewFreezeRequest`, `reviewRenewalRequest`, `assignMembership`, `renewMembership`, `verifyPasswordOtp`.
5. **HIGH — Frontend Static Quality & Navigation Defects:** 114 ESLint errors (`react-hooks/set-state-in-effect`, `purity`, `no-explicit-any`), broken `/classes` link on `MemberHome.tsx:734`, hardcoded `88%` retention in `AnalyticsCRM.tsx`, XSS-prone `javascript:` trainer social URLs.
6. **HIGH — Mobile Persistence & HTML Injection:** `offlineWorkoutStorage.ts` and `notificationStorage.ts` fail to persist on native RN (`localStorage` undefined), JWT stored in plaintext `AsyncStorage`, HTML injection in `receiptPdfMobile.ts` / `reportPdfMobile.ts`.
