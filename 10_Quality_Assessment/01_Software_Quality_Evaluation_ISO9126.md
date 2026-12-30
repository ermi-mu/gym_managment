# Software Quality Evaluation Report (ISO/IEC 9126)

**Document ID:** QA-SQA-9126-001  
**Project:** MyGym – Gym Management System  
**Evaluated By:** Ermias Mulugeta (Test Lead) & Frehiwot Zerihun (Automation/Metrics)  
**Date:** 2026-12-30  

---

## 1. Quantitative Quality Metrics (Actual Observed Values)

*All metrics below are computed directly from observed execution logs (`TC-001`–`TC-052`, `DEF-001`–`DEF-025`, Vitest V8 coverage JSONs, and ESLint baseline JSON).*

| Metric | Formula | Actual Values | Calculated Result | Interpretation |
|---|---|---|---|---|
| **Test Execution Rate** | `(Executed Test Cases / Total Planned Test Cases) × 100` | `51 / 52 × 100` | **98.08%** | All backend, DB, web, black-box, security & perf cases executed; only `TC-052` (mobile native runtime) blocked by missing emulator/`node_modules`. |
| **Test Pass Rate (Initial Baseline)** | `(Initial Passed TCs / Executed TCs) × 100` | `28 / 51 × 100` | **54.90%** | Original `main` codebase failed 23 executed TCs due to RBAC/IDOR gaps, concurrency races, XSS URLs, and ESLint errors. |
| **Test Pass Rate (Post-Fix Regression)** | `(Final Passed TCs / Executed TCs) × 100` | `49 / 51 × 100` | **96.08%** | After QA-branch fixes, 49/51 executed TCs pass (`TC-048` partial & `TC-051` ESLint/npm audit remain open). |
| **Test Failure Rate (Post-Fix Regression)** | `(Final Failed TCs / Executed TCs) × 100` | `2 / 51 × 100` | **3.92%** | Only 2 executed TCs remain failed (`TC-048` 1 header input unlabeled; `TC-051` 114 ESLint errors & audit CVEs). |
| **Automated Assertion Pass Rate (Post-Fix)** | `(Passed Automated Assertions / Total Automated Assertions) × 100` | `(66 + 7 + 9 + 8) / (66 + 7 + 9 + 9) × 100 = 90 / 91` | **98.90%** | 66/66 backend Vitest, 7/7 frontend Vitest, 9/9 Black-Box, 8/9 Playwright E2E. |
| **Requirement Coverage (FR + NFR)** | `(Requirements Covered by >=1 Executed TC / Total Requirements) × 100` | `46 / 46 × 100` | **100.00%** | Every FRS (`FR-001`–`FR-030`) and NFRS (`NFR-001`–`NFR-016`) mapped in RTM and exercised (with `NFR-016` mobile runtime noted blocked). |
| **Statement Coverage (Backend Overall)** | `(Covered Statements / Total Tracked Statements) × 100` | `1,870 / 6,029 × 100` | **31.01%** | `100%` on critical units (`memberships.status.ts`, `auth.ts`, `branchScope.ts`, `roleEmail.ts`, `qrToken.ts`); remaining 69% across unmocked controller error paths & secondary modules. |
| **Branch Coverage (Backend Overall)** | `(Covered Branches / Total Tracked Branches) × 100` | `917 / 4,041 × 100` | **22.69%** | `94.73%` on `memberships.status.ts`; `100%` on `auth.ts`, `branchScope.ts`, `roleEmail.ts`, `qrToken.ts`. |
| **Defect Density (Backend + Frontend + Mobile)** | `Total Defects / KLOC (or Source Files)` | `25 defects / 421 source files` *(approx. ~38.5 KLOC)* | **0.059 defects/file** *(~0.65 defects/KLOC est.)* | Highest concentration of defects occurred in Backend RBAC/isolation (`11` defects) and Mobile storage/PDF (`3` defects). |
| **Defect Severity Distribution** | `Count(Severity) / Total Defects × 100` | Crit: `7/25`, High: `11/25`, Med: `6/25`, Low: `1/25` | **Crit 28%, High 44%, Med 24%, Low 4%** | 72% of discovered defects were Critical or High severity. |
| **Defect Removal Efficiency (QA Cycle)** | `(Defects Closed in QA / Total Defects Found) × 100` | `16 / 25 × 100` | **64.00%** | `16` of `25` logged defects were fixed and verified closed; `94.12%` (`16/17`) of QA-hotfix-targeted defects passed regression. |

---

## 2. ISO/IEC 9126 Six-Characteristic Evaluation

| Characteristic | Sub-Characteristics Assessed | Observed Strengths | Observed Weaknesses / Open Risks | Rating (1–5) |
|---|---|---|---|---|
| **1. Functionality** | Suitability, Accuracy, Interoperability, Security | Rich feature set across 26 modules (QR gate, waitlists, promo caps, streaks, PDFs); SQL parameterization prevents SQLi. | Initial baseline had severe RBAC/IDOR gaps (`DEF-003`, `006`–`009`, `012`), hardcoded `88%` retention (`DEF-017`), and broken `/classes` link (`DEF-016`) — fixed on `qa-testing`, but `main` & mobile (`DEF-022`) remain exposed. | **3.5 / 5** *(4.2 on `qa-testing`)* |
| **2. Reliability** | Maturity, Fault Tolerance, Recoverability | MySQL `InnoDB` + parameterized queries + `verifyMemberAccess` fail-closed catch block; `FOR UPDATE` added for freeze approval. | Non-transactional `reviewRenewalRequest` / `assignMembership` patterns (`memberships.service.ts`), live `scitech_valley` missing 3 repo tables (`DEF-002`), and mobile offline storage failing to persist on native RN (`DEF-021`). | **3.0 / 5** |
| **3. Usability** | Understandability, Learnability, Operability, Attractiveness | Clean dark/lime UI, clear toast error messages (`sonner`), zero horizontal overflow on `1280x800` & `375x812` viewports. | `GlobalSearch` header input & several `<select>` controls lack `<label>`/`aria-label` (`DEF-018`); some frontend actions fail silently to `console.error`. | **3.8 / 5** |
| **4. Efficiency** | Time Behaviour, Resource Utilization | Excellent API latency (`p50 = 2.07–14.80 ms`, `p95 <= 7.53 ms` on non-bcrypt endpoints), `392.16 req/s` under 20x concurrency, `0.57 ms` DB `p50`. | `get*ById` in `leave-requests` & `trainer-requests` fetches all rows to filter in memory; `FloatingChatButton` (mobile) polls 2 endpoints every 3s. | **4.4 / 5** |
| **5. Maintainability** | Analyzability, Changeability, Stability, Testability | Clean modular Express structure (`routes`/`controller`/`service`), TypeScript `strict: true` (`0` TS errors), pure testable domain helpers (`memberships.status.ts`). | `124` ESLint issues (`114` errors) in `frontend` (`DEF-019`); zero pre-existing automated tests; live DB schema drift vs `migrations/` (`DEF-002`); duplicated `http://localhost:4000` API config. | **2.8 / 5** |
| **6. Portability** | Adaptability, Installability, Conformance | Unified `Africa/Addis_Ababa` (`+03:00`) timezone math; Vite + Expo cross-platform architecture; Dockerfiles present. | `009_schedules.sql:16` syntax ordering (`DEF-001` fixed on `qa-testing`); `mobile` `localStorage` dependency breaks persistence on native iOS/Android (`DEF-021`); live DB drift blocks clean deploy. | **3.0 / 5** |

**Overall ISO 9126 Composite Score:** **3.42 / 5.00** (*Conditional Release Readiness — see Final Release Recommendation*).
