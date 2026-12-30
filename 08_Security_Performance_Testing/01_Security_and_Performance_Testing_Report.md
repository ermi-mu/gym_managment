# Security and Performance Testing Report

**Document ID:** QA-SPT-001  
**Project:** MyGym – Gym Management System  
**Primary Testers:** Ermias Mulugeta (Security), Frehiwot Zerihun (Performance)  
**Independent Reviewers:** Eyuel Getachew, Lidet Admassu  
**Environment:** Isolated QA API (`http://127.0.0.1:4001`) + Isolated MySQL 8.0 (`127.0.0.1:3307`, `mygym_qa_test`)  
**Date:** 2026-12-30  

---

## Part A: Security Testing Results

### 1. Automated Security Suite (`06_Automated_Testing/security/`)
Executed via Vitest + Supertest (`01_auth_and_security.test.ts` + `02_rbac_and_idor_security.test.ts` — 20 security test cases):

| Security Check | TC ID | Initial Result | Defect Found | Post-Fix Retest |
|---|---|---|---|---|
| Staff vs Member JWT audience separation | `TC-007` | **PASS** (`403`) | — | **PASS** |
| Inactive / Guest Trainer login denial | `TC-004`, `TC-005` | **PASS** (`401`) | `DEF-025` (info leak before password check) | **PASS** |
| Forgot-password OTP rate limit (`3/hr` -> `429`) & 5-attempt lockout | `TC-009` | **PASS** (`429`) | — | **PASS** |
| SQL Injection payloads on login (`' OR '1'='1`) | `TC-041` | **PASS** (`400/401`) | — | **PASS** |
| Helmet headers (`x-content-type-options: nosniff`) | `TC-041` | **PASS** | — | **PASS** |
| CORS `Access-Control-Allow-Origin` enforcement | `TC-041` | **FAIL** (`*` allowed) | `DEF-014` (`app.use(cors())` ignored `env.CORS_ORIGIN`) | **PASS** |
| Non-Owner blocked on `PUT /api/organization` & `POST /api/branches` | `TC-011` | **FAIL** (`200`) | `DEF-012` | **PASS** (`403`) |
| Manager role escalation & cross-branch staff edit blocked | `TC-013` | **PASS** (`403`) | — | **PASS** |
| Cross-branch body-records read blocked (`assertMemberInScope`) | `TC-019` | **FAIL** (`200`) | `DEF-008` | **PASS** (`404`) |
| Cross-org IDOR on `member-profile` `progress-events` blocked | `TC-020` | **FAIL** (`200`) | `DEF-009` | **PASS** (`403`) |
| Manager cross-branch promo deactivation (auth BEFORE DB write) | `TC-023` | **FAIL** (`is_active` became `0`) | `DEF-003` | **PASS** (`403`, `is_active=1`) |
| Trainer blocked from `DELETE /api/members/:id` & `POST /cancel` | `TC-028` | **FAIL** (`404`/`200`) | `DEF-012` | **PASS** (`403`) |
| Personal 1-on-1 session privacy (same first name `Alex`) | `TC-032` | **FAIL** (leaked session) | `DEF-006` | **PASS** (not leaked) |
| Cross-org IDOR on class attendance roster (`Owner B` vs `Org A`) | `TC-034` | **FAIL** (`200`) | `DEF-007` | **PASS** (`404`) |
| Receptionist blocked from viewing trainer client medical info | `TC-035` | **FAIL** (`200`) | `DEF-012` | **PASS** (`403`) |
| Non-Trainer staff blocked from `/api/messages/conversations` | `TC-038` | **FAIL** (`200`) | `DEF-012` | **PASS** (`403`) |
| Push token deletion ownership check & trainer pref boolean check | `TC-039` | **FAIL** (`200`) | `DEF-012` | **PASS** (`404` & `400`) |
| Trainer social link `javascript:alert(1)` XSS payload rejection | `TC-046` | **FAIL** (`200`) | `DEF-015` | **PASS** (`400`) |

### 2. Dependency Vulnerability Audit (`npm audit --json`)
| Package Tree | Total | Critical | High | Moderate | Low | Key Vulnerable Packages |
|---|---|---|---|---|---|---|
| `backend/` | **15** | **2** | **8** | 5 | 0 | `cross-spawn`, `proxy-addr`, `multer`, `nodemailer`, `mysql2`, `zod`, `cloudinary` |
| `frontend/` | **40** | **3** | **20** | 17 | 0 | `vite`, `cross-spawn`, `proxy-addr`, `axios`, `dompurify` |
| `mobile/` | **34** | **2** | **17** | 15 | 0 | `cross-spawn`, `shell-quote`, `@xmldom/xmldom`, `@react-navigation/core` |

### 3. Open Architectural Security Findings (Logged, Not Altered Without Arch Approval)
- **`DEF-020`:** Web frontend stores JWT in `localStorage` (`fitops.accessToken`), making tokens accessible to any future XSS script; `POST /api/auth/logout` does not revoke JWTs server-side.
- **`DEF-021` & `DEF-022`:** Mobile stores JWT in plaintext `AsyncStorage` (`expo-secure-store` unused) and interpolates unescaped strings into HTML passed to `document.write()` / `printToFileAsync` in `receiptPdfMobile.ts` and `reportPdfMobile.ts`.

---

## Part B: Performance & Concurrency Testing Results

Executed via `08_Security_Performance_Testing/perf_benchmark.mjs` against `http://127.0.0.1:4001` + MySQL `127.0.0.1:3307`:

### 1. API Endpoint Latency (`NFR-006` Target: `p50 < 150ms`, `p95 < 500ms`)
| Endpoint | Method | Iterations | Errors | Min (ms) | Avg (ms) | **p50 (ms)** | **p95 (ms)** | Max (ms) | SLA Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `GET /health` | GET | 50 | 0 | 0.81 | 2.64 | **2.07** | **6.48** | 10.00 | **PASS** |
| `POST /api/auth/login` (`bcrypt` + JWT) | POST | 15 | 0 | 14.45 | 63.70 | **14.80** | **384.03** | 384.03 | **PASS** *(cold bcrypt spike)* |
| `GET /api/members` | GET | 30 | 0 | 3.59 | 4.31 | **4.05** | **5.49** | 5.63 | **PASS** |
| `GET /api/schedules` | GET | 30 | 0 | 1.93 | 3.10 | **3.13** | **4.07** | 5.03 | **PASS** |
| `GET /api/exercises` (171 rows) | GET | 30 | 0 | 3.59 | 5.29 | **4.91** | **7.53** | 8.84 | **PASS** |
| `GET /api/memberships/reports/revenue?period=monthly` | GET | 25 | 0 | 3.07 | 3.70 | **3.63** | **4.26** | 5.51 | **PASS** |
| `GET /api/class-bookings/sessions` | GET | 25 | 0 | 3.93 | 4.25 | **4.10** | **4.82** | 5.77 | **PASS** |

### 2. Concurrency & Database Query Performance (`NFR-007`)
- **20-Way Parallel Burst (`GET /api/members` & `GET /api/exercises`):**
  - Total Wall Time: **`51.00 ms`**
  - Throughput: **`392.16 req/sec`**
  - Errors: **`0 / 20`** (`0%` error rate)
  - Latency: `min = 16.91 ms`, `avg = 32.38 ms`, `p50 = 34.42 ms`, `p95 = 48.20 ms`
- **Concurrency Race Test (`TC-027`):** Parallel `reviewFreezeRequest` calls initially produced `[200, 200]` duplicate freezes (`DEF-010`); after adding `FOR UPDATE` row locking inside the transaction, retest consistently yielded `[200, 409]` with exactly `1` freeze row.
- **Direct MySQL Query Benchmark (`Members + Branches JOIN`, 30 runs):** `min = 0.37 ms`, `avg = 0.70 ms`, `p50 = 0.57 ms`, `p95 = 1.30 ms`.
- **Benchmark Process RSS Memory:** `97.15 MB`.
