# Automated Testing Report

**Document ID:** QA-AUTO-001  
**Project:** MyGym – Gym Management System  
**Primary Tester:** Frehiwot Zerihun (Automation & Performance)  
**Independent Reviewer:** Ermias Mulugeta (Test Lead)  
**Date:** 2026-12-30  

---

## 1. Source File Classification (421 Source Files + Configs/Assets)
- **Category A (Unit Tests):** `memberships.status.ts`, `progress.service.ts`, `class-bookings.service.ts` (parsers), `utils/{roleEmail,rateLimit,qrToken}.ts`, `middleware/{auth,branchScope}.ts`, `frontend/src/lib/{permissions,membership,format,apiError,offlineWorkoutStorage}.ts`.
- **Category B (Integration Tests):** Backend Express app + 26 modules tested via Vitest + Supertest against isolated MySQL `127.0.0.1:3307` (`mygym_qa_test`).
- **Category C (End-to-End Tests):** Web SPA (`127.0.0.1:5174`) driven via Playwright + Google Chrome (`06_Automated_Testing/e2e/run_e2e_and_manual_capture.mjs`).
- **Category D (Static Validation):** `tsc --noEmit` (`backend`, `frontend`), `eslint .` (`frontend`), SQL migration dry-run (`001`–`031` on port `3307`).
- **Category E (Security & Dependency Checks):** `06_Automated_Testing/security/{01_auth_and_security,02_rbac_and_idor_security}.test.ts` + `npm audit --json` (`backend`, `frontend`, `mobile`).
- **Category F (Non-Executable / Out-of-Runtime):** Markdown docs, static images/assets, CSS, presentational shadcn primitives, unbuilt `mobile/android/*` (no emulator/`node_modules`).

---

## 2. Automated Test Suites & Execution Progression

| Suite | File / Script | Initial Run | Regression Run | Log File |
|---|---|---|---|---|
| **Backend Unit & White-Box** | `06_Automated_Testing/unit/backend/*.test.ts` (4 files) | `31/34` pass (`3` fail) | **34/34 pass (100%)** | `logs/backend_unit_whitebox_initial.log` -> `logs/backend_regression.log` |
| **Backend Security (Auth/JWT/OTP/RBAC/IDOR)** | `06_Automated_Testing/security/*.test.ts` (2 files) | `9/20` pass (`11` fail) | **20/20 pass (100%)** | `logs/backend_all_initial_with_cov.log` -> `logs/backend_regression.log` |
| **Backend Module Integration & Concurrency** | `06_Automated_Testing/integration/03_*.ts`, `04_*.ts` | `5/9` pass (`4` fail) | **12/12 pass (100%)** | `logs/backend_all_initial_with_cov.log` -> `logs/backend_regression.log` |
| **Frontend Library Unit Tests** | `06_Automated_Testing/unit/frontend/frontend_libs.unit.test.ts` | **7/7 pass (100%)** | **7/7 pass (100%)** | `logs/frontend_unit.log` -> `logs/frontend_unit_regression.log` |
| **Playwright Browser E2E** | `06_Automated_Testing/e2e/run_e2e_and_manual_capture.mjs` | `5/9` pass (`4` fail) | **8/9 pass (`1` fail: `TC-048-A11Y`)** | `logs/playwright_e2e_initial.log` -> `logs/playwright_e2e_regression.log` |
| **Black-Box Automated Runner** | `04_Black_Box_Testing/run_black_box_tests.mjs` | `7/9` pass (`2` fail) | **9/9 pass (100%)** | `04_Black_Box_Testing/black_box_exec.log` -> `black_box_regression.log` |

**Combined Automated Backend Summary (Final Regression):** **8/8 files passed, 66/66 tests passed (`EXIT=0`)**.  
**Combined Automated/Scripted Assertions (Post-Fix):** **90/91 passed (`98.90%`), 1 failed (`TC-048-A11Y` remaining unlabeled header search input)**.

---

## 3. Code Coverage Results (Vitest V8)

### Backend Overall Coverage (`06_Automated_Testing/coverage/backend-regression/coverage-summary.json`)
- **Statements:** `31.01%` (`1,870 / 6,029`)
- **Branches:** `22.69%` (`917 / 4,041`)
- **Functions:** `37.82%` (`244 / 645`)
- **Lines:** `31.35%` (`1,823 / 5,814`)

### Targeted Critical Units Coverage (White-Box + Integration)
| File | Statement % | Branch % | Function % | Notes |
|---|---|---|---|---|
| `modules/memberships/memberships.status.ts` | **100.00%** | **94.73%** | **100.00%** | All 8 basis paths verified (`TC-024`) |
| `middleware/auth.ts` | **100.00%** | **100.00%** | **100.00%** | All JWT audience checks covered |
| `middleware/branchScope.ts` | **100.00%** | **100.00%** | **100.00%** | Branch lock & Owner scope covered |
| `utils/roleEmail.ts` | **100.00%** | **100.00%** | **100.00%** | All domain rules covered |
| `utils/qrToken.ts` | **100.00%** | **100.00%** | **100.00%** | 64-char hex generator covered |
| `utils/rateLimit.ts` | **81.25%** | **70.00%** | **100.00%** | Only >10,000-entry GC branch unhit |
| `modules/class-bookings/class-bookings.service.ts` | **75.60%** | **58.33%** | — | Parsers, booking, waitlist, promotion, staff roster |
| `modules/member-profile/progress.service.ts` | **40.56%** | **59.72%** | — | `100%` on pure math/milestone helpers |

### Frontend `src/lib/*` Unit Coverage (`06_Automated_Testing/coverage/frontend/coverage-summary.json`)
- **Overall (`src/lib` incl. PDF generators):** `29.42%` statements, `30.68%` branches, `42.68%` functions.
- **Targeted Pure Helpers:** `permissions.ts` (`91.66%` stmts, `100%` lines), `membership.ts` (`85.71%` stmts, `76.66%` branches), `format.ts` (`64.10%` stmts), `apiError.ts` (`58.00%` stmts).
