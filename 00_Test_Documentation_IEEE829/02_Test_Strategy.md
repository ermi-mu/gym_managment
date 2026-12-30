# MyGym – Test Strategy Document

**Document ID:** QA-TS-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## 1. Strategic Objectives
1. Validate functional correctness across all 30 FRS requirements (`FR-001`–`FR-030`) and 26 backend modules.
2. Uncover and evidence security vulnerabilities (broken access control, IDOR, XSS, CORS, rate-limit/OTP flaws) and data-integrity defects (transaction races, schema drift).
3. Achieve objective white-box metrics (CFG, Cyclomatic Complexity, V8 statement & branch coverage) on critical decision functions.
4. Combine automated repeatability (Vitest, Supertest, Playwright, ESLint) with exploratory human-centric manual & black-box verification.

## 2. Test Levels & Techniques

| Level | Primary Tool / Method | Scope | Coverage / Depth Goal |
|---|---|---|---|
| **Static Testing** | `tsc --noEmit`, ESLint 10, `npm audit`, SQL dry-run | All TypeScript files, `package-lock.json`, 31 migrations | 100% source & schema scan |
| **Unit Testing (White-Box)** | Vitest + `@vitest/coverage-v8` | Pure backend & frontend business logic functions | Statement & branch coverage >= 80% on targeted units; 100% basis paths on 4 CFG functions |
| **Integration Testing** | Vitest + Supertest + Isolated MySQL `3307` | API routes + controllers + services + DB persistence | All 26 modules exercised; CRUD, transactions, RBAC, error codes |
| **Black-Box Testing** | EP, BVA, Decision Table, State Transition, Error Guessing, Use Case | Auth, Promo Codes, Memberships, Class Bookings, Body/Progress, Trainer Requests | Boundary & invalid input matrices |
| **End-to-End (E2E)** | Playwright (Chromium) | Critical web flows across Owner, Receptionist, Trainer, Member | Multi-step browser flows + console error check |
| **Manual & UI/UX** | Google Chrome (Desktop `1280x800` & Mobile `375x812`) | Forms, navigation, error messages, responsive layout, accessibility | Evidence screenshots & checklist |
| **Security Testing** | Automated Supertest security suite + manual payload checks | Auth, JWT, RBAC, IDOR, SQLi, XSS, CORS, OTP rate limit, `npm audit` | Every OWASP-relevant surface checked |
| **Performance Testing** | Node async benchmark script (`http` + `mysql2` timing) | API latency, concurrent requests (20x), DB query latency, page load | p50, p95, max latency, throughput, error rate |

## 3. Isolated Test Data & Environment Strategy
- **Zero Production Touch:** A separate user-space `mysqld` daemon is planned on `127.0.0.1:3307` (`mygym_qa_test`), leaving `127.0.0.1:3306` (`scitech_valley`) untouched.
- **Test Accounts:** Synthetic QA accounts (`qaowner@owner.app`, `qamanager@manager.app`, `qareception@reception.app`, `qatrainer@trainer.app`, `qaguest@guesttrainer.app`, `qamember1@member.app`, `qamember2@member.app`, plus a second org `Org B` for cross-tenant isolation testing).
- **Defect Policy:** All discovered defects (from static analysis and dynamic testing) are logged transparently in `09_Defect_Management/`. Safe, authorized fixes on the `qa-testing` branch are verified via retest and regression runs while preserving original failed evidence.
