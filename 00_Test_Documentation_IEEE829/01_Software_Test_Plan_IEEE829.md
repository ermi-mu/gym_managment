# MyGym – Software Test Plan (IEEE 829 Standard)

**Document ID:** QA-STP-829-001  
**Project:** MyGym – Gym Management System  
**Version:** 1.0 (Pre-Execution Baseline)  
**Date:** 2026-12-30  
**Prepared By:** Ermias Mulugeta (Test Lead) & QA Team  

---

## 1. Test Plan Identifier
`MYGYM-STP-2026-V1.0` — Master Software Test Plan covering static, unit, integration, black-box, white-box, end-to-end, manual, security, and performance testing of MyGym (`qa-testing` branch).

## 2. Introduction
MyGym is a multi-branch gym management platform spanning a TypeScript/Express 5 REST API (`backend/`), a React 19/Vite 8 Web SPA (`frontend/`), a React Native/Expo 57 mobile application (`mobile/`), and a MySQL 8.0 database (`53` tables across `31` migrations). This IEEE 829 test plan establishes objectives, scope, methods, team assignments, schedules, and exit criteria prior to executing any tests.

## 3. Test Items
- **TI-01:** Backend REST API (`backend/src/app.ts`, `middleware/`, `utils/`, `jobs/`, and 26 domain modules — 147 endpoints).
- **TI-02:** Database Migrations & Schema (`backend/src/db/migrate.ts`, `001`–`031` SQL scripts).
- **TI-03:** Web Frontend SPA (`frontend/src/`, 37+ routed pages across Auth, Staff, Trainer, and Member portals, plus `lib/` helpers and PDF generators).
- **TI-04:** Mobile Application (`mobile/src/`, static code/security inspection of 77 source files).

## 4. Features to be Tested
All 30 Functional Requirements (`FR-001` to `FR-030`) and 16 Non-Functional Requirements (`NFR-001` to `NFR-016`):
- Staff & Member authentication, JWT verification, password change, 3-step forgot-password OTP recovery.
- Organization & branch management, branch-scoped RBAC across 6 actor types (`Owner`, `Manager`, `Receptionist`, `Trainer`, `Guest Trainer`, `Member`).
- Staff HR, role-email enforcement, weekly shift templates, staff leave requests & trainer `'On Leave'` enforcement.
- Member onboarding, profile & goal weight/BMI milestones, medical records, body composition & measurement tracking.
- Packages (peak/off-peak windows), promo codes (<= 15% cap), membership lifecycle (assign, renew, upgrade, downgrade, freeze, cancel, member freeze/renewal requests), payment ledger & corrections.
- QR access control (`verifyMemberAccess`, `/api/access/scan`, `/api/staff-access/scan`) and attendance logs.
- Group class scheduling, capacity/15-slot waitlist booking, 30-minute cutoff cancellation & auto-promotion, staff attendance marking.
- Exercise library (171 seeded exercises), trainer/personal workout plans, weekly views, completions, and streaks.
- Trainer profiles, trainer requests/unassign, 1-on-1 trainer sessions, trainer reviews, trainer KPI performance, direct messaging, live notifications & preferences, revenue/analytics reports.

## 5. Features Not to be Tested (Execution Boundaries)
- **Live Production Database (`scitech_valley`):** Strictly read-only inspection; zero test mutations permitted.
- **Native Mobile Binary Execution (Android/iOS):** `mobile/node_modules` is absent and no emulator/device is connected (covered via static/security inspection; runtime cases marked `Blocked`).
- **External SaaS Delivery:** Real Cloudinary CDN uploads and real Gmail SMTP delivery (covered up to local Multer & console-mailer boundaries).

## 6. Approach
A risk-based, multi-layered verification approach executed strictly after Phase 1–3 documentation sign-off:
1. **Static Analysis:** `tsc --noEmit`, ESLint (`frontend`), `npm audit` across all packages, fresh SQL migration dry-run.
2. **White-Box & Unit Testing (Vitest):** Pure functions & core decision logic (`computeMembershipStatus`, `parseSessionStart/End`, `getUnlockedMilestones`/`computeProgressPercent`, `FixedWindowRateLimiter`, `roleEmail`, `effectiveBranchId`, `frontend/src/lib/*`) with CFG analysis, Cyclomatic Complexity, and V8 statement/branch coverage.
3. **API Integration Testing (Vitest + Supertest):** Automated endpoint suites against an isolated local test MySQL 8.0 instance (`127.0.0.1:3307`, `mygym_qa_test`).
4. **Black-Box Testing:** Equivalence Partitioning, Boundary Value Analysis, Decision Tables, State Transitions, Error Guessing, and Use Case Testing across all major modules.
5. **End-to-End & Manual Browser Testing:** Playwright headless/headed browser automation + manual exploratory, responsive (`1280x800` & `375x812`), usability, and accessibility testing across roles.
6. **Security & Performance Testing:** RBAC/IDOR/CORS/JWT/SQLi/XSS/OTP-brute-force verification + API latency, concurrency, and DB query benchmarking on isolated test servers.

## 7. Item Pass/Fail Criteria
- **Test Case Pass:** Actual result matches expected result with zero unhandled 500 errors, zero uncaught browser console/page errors, and expected DB state persisted.
- **Test Case Fail:** Functional mismatch, security/RBAC bypass, data corruption, unhandled 500, or UI crash.
- **Release Readiness Gate (Exit Criteria):** 100% of Critical/High priority test cases executed; 0 open Critical/Severity-1 security or data-loss defects; automated unit + integration + E2E suites executed with reproducible logs and coverage metrics.

## 8. Suspension Criteria and Resumption Requirements
- **Suspension:** If the isolated test DB or backend server fails to boot, or a blocker defect (e.g., `009_schedules.sql` syntax error) prevents schema creation.
- **Resumption:** Document the blocker defect in `09_Defect_Management/`, apply an authorized minimal QA-environment workaround or verified fix on `qa-testing` branch, log the fix & retest, and resume execution.

## 9. Test Deliverables
- Phase 1: `01_Project_Analysis/` (Architecture, Modules, DB, API, Roles, FRS, NFRS, Scope/Limitations)
- Phase 2: `00_Test_Documentation_IEEE829/` (Test Plan, Strategy, Scenarios, Test Cases, Test Data, RTM, Environment, Risk Assessment)
- Phase 3: `02_Team_Management/` (Team details, Responsibility/Module/Allocation matrices, Schedule, Peer Review Record)
- Phase 4–11: `03_Testing_Tools/` through `10_Quality_Assessment/` (tool configs, scripts, raw logs, screenshots, coverage, defect register, ISO 9126 evaluation)
- Phase 12: `11_Final_Deliverables/` (Word `.docx`, `.pdf`, and Excel `.xlsx` workbooks)

## 10. Testing Tasks
1. Complete Phase 1–3 documentation and peer review sign-off.
2. Provision isolated MySQL test instance (`127.0.0.1:3307`) and install Vitest, Supertest, Playwright, `@vitest/coverage-v8` cleanly.
3. Implement and execute unit, integration, white-box, and E2E automated tests.
4. Execute black-box, manual browser, security, and performance tests; capture screenshots and logs.
5. Log all defects with severity/priority/evidence; verify authorized fixes via retest and regression runs.
6. Compute ISO 9126 quality metrics and generate final `.docx`, `.pdf`, and `.xlsx` reports.

## 11. Environmental Needs
- Host OS: Linux x86_64, Node.js `v24.18.0`, npm `11.16.0`, Python `3.12.3`.
- Isolated Test DB: MySQL `8.0.46` running on `127.0.0.1:3307` (`mygym_qa_test`), completely separate from port `3306` (`scitech_valley`).
- Isolated Test Servers: Backend API on `http://127.0.0.1:4001`, Frontend Vite server on `http://127.0.0.1:5174`.
- Browser: Google Chrome `158.0.8127.36` / Playwright Chromium.

## 12. Responsibilities
- **Ermias Mulugeta (Test Lead & Backend/Security):** Plan review, auth/JWT/RBAC/API security testing, final QA sign-off.
- **Lidet Admassu (Frontend & UI/UX):** Web portal forms, navigation, responsive design, usability/accessibility, UI defect logging.
- **Eyuel Getachew (Database & Integration):** MySQL schema/migrations, constraints, CRUD/transactions, backend-DB integration.
- **Frehiwot Zerihun (Automation & Performance):** Vitest/Playwright setup, unit/integration/E2E scripts, coverage & latency benchmarks.
- **Roba Rikita (Manual, Functional & Acceptance):** End-to-end manual user journeys, positive/negative/edge cases, screenshots, UAT.
*(Every critical module has a primary tester + independent peer reviewer per `02_Team_Management/03_Module_Assignment_Matrix.md`.)*

## 13. Staffing and Training Needs
All 5 QA team members have role-aligned skills in TypeScript, REST APIs, SQL, Vitest, and Playwright. Cross-review guidelines are documented in `02_Team_Management/`.

## 14. Schedule
Structured 6-milestone execution schedule documented in `02_Team_Management/05_Testing_Schedule.md` (Analysis & Docs -> Tooling -> Unit/White-Box -> Integration/Black-Box -> E2E/Manual/Security/Perf -> Defect Retest & Final Reporting).

## 15. Risks and Contingencies
Detailed in `00_Test_Documentation_IEEE829/08_Risk_Assessment.md` (covering schema migration blocker, live DB drift, RBAC gaps, offline mobile runtime absence, and third-party placeholder credentials).

## 16. Approvals
| Role | Name | Sign-Off Status | Date |
|---|---|---|---|
| Test Lead & Security | Ermias Mulugeta | Approved (Pre-Execution Baseline) | 2026-12-30 |
| Frontend & UI/UX Peer | Lidet Admassu | Reviewed & Approved | 2026-12-30 |
| Database & Integration Peer | Eyuel Getachew | Reviewed & Approved | 2026-12-30 |
| Automation & Performance Peer | Frehiwot Zerihun | Reviewed & Approved | 2026-12-30 |
| Manual & Acceptance Peer | Roba Rikita | Reviewed & Approved | 2026-12-30 |
