# MyGym – Software Testing & Quality Assurance Repository

**Project Under Test:** MyGym – Gym Management System (Multi-Branch Web, REST API, Mobile & MySQL)  
**Testing Branch:** `qa-testing`  
**Standards:** IEEE 829 (Software Test Documentation), IEEE 830 (SRS), ISO/IEC 9126 (Software Quality Evaluation)  
**QA Date:** 2026-12-30  

> **Repository Scope Note:** Per project submission requirements, application source directories (`backend/`, `frontend/`, `mobile/`, `MOBILE_SETUP.md`) were removed from this repository after completing all static, unit, white-box, integration, black-box, E2E, manual, security, and performance tests. A full backup of the original application code is preserved separately outside this directory. All QA documentation, automated test scripts, raw logs, V8 coverage reports, screenshots, Excel workbooks, Word documents, and PDFs (including the full SRS) are contained here.

---

## QA Team & Responsibilities

| Member | QA Role | Primary TCs | Peer Reviews | Defects Logged |
|---|---|---|---|---|
| **Ermias Mulugeta** | Test Lead & Backend / Security Tester | 19 | 13 | 10 |
| **Lidet Admassu** | Frontend & UI / UX Tester | 4 | 7 | 4 |
| **Eyuel Getachew** | Database & Integration Tester | 9 | 13 | 3 |
| **Frehiwot Zerihun** | Automation & Performance Tester | 12 | 5 | 5 |
| **Roba Rikita** | Manual, Functional & Acceptance Tester | 8 | 13 | 3 |

---

## Key Final QA Metrics (Observed Results)

| Metric | Value | Notes |
|---|---|---|
| **Planned / Executed / Blocked TCs** | `52` / `51` (**98.08%**) / `1` | `TC-052` (Mobile native runtime) blocked by missing emulator/`node_modules` |
| **Initial Baseline Pass Rate** | **54.90%** (`28 / 51`) | Measured on unmodified `main` codebase |
| **Post-Fix Regression Pass Rate** | **96.08%** (`49 / 51`) | `2` open failures: `TC-048` (1 header search input unlabeled) & `TC-051` (ESLint/audit) |
| **Backend Automated Tests (Vitest + Supertest)** | **66 / 66 (100%)** | `8/8` suites passed (`EXIT=0`) against isolated MySQL `8.0.46` (`127.0.0.1:3307`) |
| **Frontend Unit Tests (Vitest `jsdom`)** | **7 / 7 (100%)** | Covers `permissions`, `membership`, `format`, `apiError`, `offlineWorkoutStorage` |
| **Black-Box Suite (EP/BVA/DT/State/EG/UC)** | **9 / 9 (100%)** | Improved from `7/9` initial |
| **Playwright Browser E2E** | **8 / 9 (88.89%)** | `0` page errors; `1` partial a11y item (`TC-048-A11Y`) |
| **Backend V8 Code Coverage (Overall)** | **31.01% Stmts / 22.69% Branches** | `100%` statement coverage on critical pure/security units (`memberships.status`, `auth`, `branchScope`, `roleEmail`, `qrToken`) |
| **API Performance & Concurrency** | **p50: 2.07–14.80 ms \| 392.16 req/s** | `20`-way concurrent burst with `0` errors; DB JOIN `p50 = 0.57 ms` |
| **Defects Logged / Closed / Open** | **25** / **16 Closed** / **9 Open** | `7` Critical, `11` High, `6` Medium, `1` Low; `1` Reopened (`DEF-018`), `8` Assigned (`DEF-002`, `019`–`025`); **64.00% DRE** |
| **ISO/IEC 9126 Composite Quality Score** | **3.42 / 5.00** | Efficiency `4.4`, Usability `3.8`, Functionality `3.5`, Reliability `3.0`, Portability `3.0`, Maintainability `2.8` |

---

## Testing, Analysis & Reporting Tools Used

All QA activities—from static analysis and automated regression to evidence collection and final Word/PDF/Excel reporting—were executed using free, industry-standard tools:

| Tool | Category | How It Was Used in This Project | Key Output / Evidence |
|---|---|---|---|
| **Vitest (`^5.x`) & `@vitest/coverage-v8`** | Unit, White-Box & Coverage | Executed backend pure logic/CFG tests, backend Express integration/security suites, and frontend `jsdom` library tests while collecting V8 statement, branch, function, and line coverage. | `66/66` backend tests, `7/7` frontend unit tests, `06_Automated_Testing/coverage/` |
| **Supertest** | API Integration & Security Testing | Issued real HTTP requests directly against Express `app` (`POST /login`, RBAC/IDOR matrix, OTP rate limits, concurrent freeze approvals, QR scans, promo BVA). | `06_Automated_Testing/security/`, `06_Automated_Testing/integration/` |
| **Playwright & Google Chrome (`158.0.8127.36`)** | E2E, Black-Box UI & Responsive Testing | Automated multi-role browser workflows (Owner, Receptionist, Trainer, Member), checked `javascript:` XSS URL handling, verified `<label>` accessibility, measured desktop (`1280x800`) and mobile (`375x812`) layout overflow, and captured UI screenshots. | `8/9` E2E checks passing, `18` PNG screenshots in `04_Black_Box_Testing/`, `06_Automated_Testing/`, `07_Manual_Testing/` |
| **MySQL `8.0.46` (Isolated Port `3307`)** | Isolated Test Database | Ran a separate user-space `mysqld` instance (`mygym_qa_test`) to verify all `31` SQL migrations cleanly and isolate stateful API/E2E mutations from the live `scitech_valley` (`3306`) database. | `06_Automated_Testing/logs/migration_baseline_tc001.log` |
| **ESLint (`10.6.0`) & TypeScript (`tsc --noEmit`)** | Static Code Analysis | Scanned TypeScript compilation (`backend` and `frontend` = `0` errors) and frontend React hooks/purity lint rules (`199` files scanned -> `124` baseline findings). | `03_Testing_Tools/frontend_eslint_baseline.json` |
| **`npm audit`** | Dependency Vulnerability Scanning | Audited lockfiles across `backend/`, `frontend/`, and `mobile/` for known CVEs (`15`, `40`, and `34` vulnerabilities respectively). | `08_Security_Performance_Testing/*_npm_audit.json` |
| **Node `perf_hooks` & `mysql2` Benchmark** | Performance & Concurrency Testing | Measured `p50`/`p95`/`max` API latencies across `7` endpoints, `20`-way parallel burst throughput (`392.16 req/s`), and direct MySQL JOIN latency (`0.57 ms` `p50`). | `08_Security_Performance_Testing/perf_results.json` |
| **Microsoft Excel (`ExcelJS` -> `.xlsx`)** | Structured Test Management & Metrics Workbook | Built a formatted 6-worksheet Excel workbook (`MyGym_QA_Workbooks.xlsx`) tracking the Summary Dashboard, all `52` Test Cases (Initial & Final status), Requirements Traceability Matrix (`46` FRs/NFRs), `25`-item Defect Register, `5`-member Team Allocation, and ISO 9126 Metrics. | `11_Final_Deliverables/MyGym_QA_Workbooks.xlsx` |
| **Word (`docx`) & LibreOffice (`soffice --headless`)** | Formal Report & SRS Authoring (`.docx` & `.pdf`) | Generated formatted Word documents and exported print-ready PDFs for the SRS (`24` pages), IEEE 829 Test Plan, Consolidated Technical Testing Reports, and Final QA Summary Report. | `11_Final_Deliverables/*.docx`, `11_Final_Deliverables/*.pdf`, `01_Project_Analysis/*.pdf` |

*(Detailed tool installation, configurations, commands, advantages, and limitations are documented in [`03_Testing_Tools/01_Selected_Testing_Tools.md`](03_Testing_Tools/01_Selected_Testing_Tools.md) and [`03_Testing_Tools/02_Tool_Execution_Evidence.md`](03_Testing_Tools/02_Tool_Execution_Evidence.md).)*

---

## Primary PDF, Word, Excel & Presentation Deliverables (`11_Final_Deliverables/`)

### v1.1 Submission Package (2026-12-31)

| Deliverable | Format | Description |
|---|---|---|
| [`01_Test_Plan.pdf`](11_Final_Deliverables/01_Test_Plan.pdf) | PDF / DOCX | IEEE 829 Software Test Plan v1.1 (16 sections; adds Chapter 3 criteria, next-cycle effort estimate, `TC-053`, and Dec 31 recheck) |
| [`02_Test_Suite.xlsx`](11_Final_Deliverables/02_Test_Suite.xlsx) | Excel (`.xlsx`) | 14-sheet test suite workbook (`22` scenarios, `53` cases, traceability, manual testing, live retest, `26` defects including `DEF-026`) |
| [`03_Test_Report.pdf`](11_Final_Deliverables/03_Test_Report.pdf) | PDF / DOCX | Final Test Report (`53` planned / `52` executed / `1` blocked, `49/52` pass rate, security/performance, whitebox rerun, ISO 9126) |
| [`04_Presentation.pptx`](11_Final_Deliverables/04_Presentation.pptx) | PowerPoint (`.pptx`) | 14-slide project presentation with speaker notes |

### v1.0 Comprehensive Documentation & Workbooks (2026-12-30)

| Deliverable | Format | Description |
|---|---|---|
| [`MyGym_SRS_Software_Requirements_Specification.pdf`](11_Final_Deliverables/MyGym_SRS_Software_Requirements_Specification.pdf) | PDF / DOCX | Complete SRS (`FR-001`–`FR-030`, `NFR-001`–`NFR-016`), System Architecture, Modules, 53-Table DB Analysis, 147 API Endpoints, Roles & Permissions |
| [`MyGym_IEEE829_Test_Plan_and_Analysis.pdf`](11_Final_Deliverables/MyGym_IEEE829_Test_Plan_and_Analysis.pdf) | PDF / DOCX | Complete 16-section IEEE 829 Software Test Plan & 52-Case Execution Matrix |
| [`MyGym_Complete_QA_Final_Report.pdf`](11_Final_Deliverables/MyGym_Complete_QA_Final_Report.pdf) | PDF / DOCX | Executive Summary, Test Results, Security/Performance Analysis, Defect Summary, ISO 9126 Score & Release Recommendation |
| [`MyGym_Testing_Technical_Reports.pdf`](11_Final_Deliverables/MyGym_Testing_Technical_Reports.pdf) | PDF / DOCX | Consolidated Black-Box, White-Box CFG, Automated, Manual, Security/Perf, Defect Register, ISO 9126 & Individual Tester Reports |
| [`MyGym_QA_Workbooks.xlsx`](11_Final_Deliverables/MyGym_QA_Workbooks.xlsx) | Excel (`.xlsx`) | 6-sheet workbook: `Summary_Dashboard`, `Test_Cases`, `Traceability_Matrix`, `Defect_Register`, `Team_Allocation`, `Quality_Metrics_ISO9126` |

*(A copy of the SRS PDF is also available at [`01_Project_Analysis/MyGym_SRS_Software_Requirements_Specification.pdf`](01_Project_Analysis/MyGym_SRS_Software_Requirements_Specification.pdf).)*

---

## Run the Standalone White-Box Tests (`06_Automated_Testing/whitebox-rerun/`)

A standalone Vitest harness using recovered module sources is included in `06_Automated_Testing/whitebox-rerun/` and wired directly to `06_Automated_Testing/unit/` (including `extra_paths.whitebox.test.ts` with `DEF-026` as an expected failure):

```bash
cd 06_Automated_Testing/whitebox-rerun
npm install
npm test                  # fixed code: all pass; DEF-026 is marked as an expected failure
npm run test:before-fix   # DEF-004 and DEF-005 put back: 3 tests fail
```

*(Note: API, browser E2E, and performance tests require the full application and MySQL test database; their execution logs and scripts remain in `06_Automated_Testing/`, `04_Black_Box_Testing/`, and `08_Security_Performance_Testing/`.)*

---

## Repository Directory Structure

| Directory | Contents |
|---|---|
| `00_Test_Documentation_IEEE829/` | IEEE 829 Test Plan (16 sections), Test Strategy, Scenarios, 52 Detailed Test Cases, Test Data Spec, RTM, Test Environment, Risk Assessment |
| `01_Project_Analysis/` | Architecture, Module Inventory (`421` source files), Database Analysis (`53` tables), API Docs (`147` endpoints), Roles/RBAC, FRS, NFRS, Scope/Risks, & **SRS PDF** |
| `02_Team_Management/` | Team Details, RACI Matrix, Module Assignment & Peer Review Matrix, Individual Work Allocation, Testing Schedule, Peer Review Record (`PR-001`–`PR-008`) |
| `03_Testing_Tools/` | Tool Selection & Setup Docs, Tool Execution Evidence, preserved Vitest configs, and `frontend_eslint_baseline.json` (`124` ESLint findings) |
| `04_Black_Box_Testing/` | Black-Box Report (EP, BVA, Decision Table, State Transition, Error Guessing, Use Case), automated Black-Box runner, logs, and `4` UI screenshots |
| `05_White_Box_Testing/` | White-Box CFG diagrams (Mermaid), node/edge counts, Cyclomatic Complexity $V(G)$, basis paths, and V8 coverage analysis |
| `06_Automated_Testing/` | Vitest unit/white-box/integration/security scripts, Playwright E2E script, V8 HTML/JSON coverage reports, execution logs, and `8` E2E screenshots |
| `07_Manual_Testing/` | Manual UI/UX, accessibility, responsive (`1280x800` & `375x812`), and Member acceptance report + `6` screenshots |
| `08_Security_Performance_Testing/` | Security & Performance Report, `npm audit` JSONs (`backend`, `frontend`, `mobile`), and Node `perf_hooks` latency/concurrency benchmark scripts & results |
| `09_Defect_Management/` | Central Defect Register (`DEF-001`–`DEF-025`) with severity, steps to reproduce, initial evidence, and post-fix retest statuses |
| `10_Quality_Assessment/` | ISO/IEC 9126 Quality Evaluation with exact formulas, numerators/denominators, calculations, and interpretations |
| `11_Final_Deliverables/` | Final Word (`.docx`), PDF (`.pdf`), Excel (`.xlsx`), Individual Tester Performance Report, and Final Test Summary Report |

---

## Final Release Recommendation

- **Unmodified `main` branch:** **NO-GO** for immediate production release due to unguarded admin/financial APIs, cross-org IDORs, concurrency race conditions, XSS social links, and schema drift.
- **Web & Backend (`qa-testing` fixes):** **CONDITIONAL GO** only after merging the 16 verified QA fixes (`DEF-001`, `DEF-003`–`DEF-017`) and synchronizing the live `scitech_valley` database schema (`DEF-002`).
- **Mobile Application:** **NO-GO** until native storage persistence (`DEF-021`), PDF HTML injection (`DEF-022`), and push notification routing (`DEF-023`) are resolved and tested on an emulator/device.
