# MyGym – Test Environment Specification

**Document ID:** QA-ENV-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## 1. Hardware & OS Environment
- **Host OS:** Linux (`x86_64`)
- **Runtime:** Node.js `v24.18.0`, npm `11.16.0`, Python `3.12.3`
- **Browsers:** Google Chrome `158.0.8127.36`, Playwright Chromium

## 2. Isolated Test Topology (Non-Production)
| Component | Production / Existing (DO NOT TOUCH) | Isolated QA Test Environment |
|---|---|---|
| **Git Branch** | `main` (clean backup at `/home/ermi/gym_managment_qa_backup`) | `qa-testing` |
| **MySQL Server** | `127.0.0.1:3306` (`scitech_valley`) | `127.0.0.1:3307` (`mygym_qa_test`, isolated datadir `/tmp/mygym_qa_mysql`) |
| **Backend API** | Port `4000` (not started on prod DB) | `http://127.0.0.1:4001` (`NODE_ENV=test`, `JWT_SECRET=qa_test_secret_...`, SMTP unset -> console OTP mode) |
| **Frontend Web** | Port `5173` | `http://127.0.0.1:5174` (`VITE_API_URL=http://127.0.0.1:4001`) |
| **Mobile App** | Expo project (`mobile/`) | Static & security inspection only (`mobile/node_modules` absent; no emulator) |

## 3. Environment Preparation Prerequisites
1. Initialize isolated MySQL 8.0 datadir under `/tmp/mygym_qa_mysql` and start `mysqld` on `127.0.0.1:3307`.
2. Create `mygym_qa_test` database and run migrations `001`–`031` (recording any migration blocker before applying QA-branch fix).
3. Seed deterministic QA fixture data (2 organizations, 3 branches, 6 role accounts, packages, promo codes, exercises, classes, workout plans).
4. Install `vitest`, `@vitest/coverage-v8`, `supertest`, `@types/supertest`, and `playwright` safely as devDependencies/local tools without breaking existing `backend` or `frontend` dependencies.
