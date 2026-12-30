# Testing Tools Documentation

**Document ID:** QA-TL-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## Selected Testing Tools Overview

| # | Tool | Role / Purpose | Target Stack |
|---|---|---|---|
| 1 | **Vitest (`^4.x`) + `@vitest/coverage-v8`** | Unit testing, White-Box path/branch testing, V8 statement & branch coverage, and integration test runner | `backend/` & `frontend/` |
| 2 | **Supertest (`^7.x`)** | Automated HTTP/REST API integration, RBAC, concurrency, and security testing against Express `app` | `backend/` (`src/app.ts`) |
| 3 | **Playwright (`^1.x`) + Google Chrome (`158.0.8127.36`)** | Automated headless/headed browser E2E testing, black-box UI checks, responsive viewport verification, screenshot capture | `frontend/` (`127.0.0.1:5174`) |
| 4 | **ESLint (`^10.6.0`) + TypeScript (`tsc --noEmit`)** | Static code analysis, React hooks/purity rules, type safety | `backend/` & `frontend/` |
| 5 | **MySQL 8.0 Isolated Instance (`127.0.0.1:3307`)** | Dedicated non-production test database (`mygym_qa_test`) for migration dry-runs and stateful API/E2E testing | `backend/src/db/` |

---

## 1. Vitest + `@vitest/coverage-v8`
- **Purpose:** Fast ESM/TypeScript unit & integration test execution with V8 statement, branch, function, and line coverage.
- **Installation:**
  - `cd backend && npm install -D vitest @vitest/coverage-v8 supertest @types/supertest`
  - `cd frontend && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install -D vitest @vitest/coverage-v8 jsdom playwright`
- **Configuration:**
  - `backend/vitest.config.ts`: Runs node-environment suites under `06_Automated_Testing/unit/backend/`, `06_Automated_Testing/integration/`, and `06_Automated_Testing/security/`, outputting V8 coverage to `06_Automated_Testing/coverage/backend/`.
  - `frontend/vitest.config.ts`: Runs `jsdom`-environment suites under `06_Automated_Testing/unit/frontend/`, resolving `@/` alias and outputting V8 coverage to `06_Automated_Testing/coverage/frontend/`.
- **Execution Commands:**
  - `cd backend && npm run test:coverage`
  - `cd frontend && npx vitest run --coverage`
- **Advantages:** Native TypeScript support without separate Babel setup, instant re-runs, built-in V8 branch/statement coverage.
- **Limitations:** Express routes relying on `mysql2` pool require an isolated MySQL instance (provided via `127.0.0.1:3307`) for true SQL integration verification.

---

## 2. Supertest
- **Purpose:** Fires real HTTP requests directly against `backend/src/app.ts` (including Express 5 error handler, Helmet, CORS, Multer, Zod, JWT middleware) without port conflicts.
- **Execution:** Invoked inside Vitest integration & security test suites (`06_Automated_Testing/integration/` and `06_Automated_Testing/security/`).
- **Advantages:** Tests real middleware chains, headers, status codes, and DB side effects in milliseconds.
- **Limitations:** Does not execute browser JavaScript/React UI (covered by Playwright).

---

## 3. Playwright (with System Google Chrome)
- **Purpose:** Drives real Chromium/Chrome instances across Staff, Trainer, and Member routes, captures screenshots, inspects console/page errors, and verifies responsive viewports (`1280x800` and `375x812`).
- **Configuration:** `06_Automated_Testing/e2e/run_e2e.mjs` launches `/usr/bin/google-chrome` via Playwright against `http://127.0.0.1:5174` (Vite) and `http://127.0.0.1:4001` (Backend API on isolated MySQL `3307`).
- **Execution Command:** `node 06_Automated_Testing/e2e/run_e2e.mjs`
- **Advantages:** Real browser DOM, `localStorage`, CSS layout, network & console interception, deterministic PNG screenshot evidence.
- **Limitations:** Requires running isolated frontend & backend servers during execution.

---

## 4. ESLint & `tsc --noEmit` (Static Analysis)
- **Purpose:** Detects TypeScript compilation errors, React hook violations, unused variables, and unsafe `any` usage before runtime.
- **Execution Commands:**
  - `cd backend && npx tsc --noEmit`
  - `cd frontend && npx tsc --noEmit && npx eslint . -f json > ../03_Testing_Tools/frontend_eslint_baseline.json`
- **Baseline Results:** `backend` `tsc` = 0 errors; `frontend` `tsc` = 0 errors; `frontend` ESLint = **124 problems (114 errors, 10 warnings across 51 of 199 files)**.

*(Post-execution logs, screenshots, and coverage artifacts are stored in `06_Automated_Testing/logs/`, `06_Automated_Testing/screenshots/`, and `06_Automated_Testing/coverage/`.)*
