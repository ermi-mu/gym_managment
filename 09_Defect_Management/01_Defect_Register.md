# MyGym – Central Defect Management Register (Post-Retest & Regression)

**Document ID:** QA-DEF-001  
**Project:** MyGym – Gym Management System  
**Workflow Statuses:** `New -> Assigned -> Fixed -> Retest -> Closed` (or `Reopened`)  
**Policy:** Initial failures preserved transparently; every fix verified via retest and full regression on `qa-testing`.

---

## Summary by Severity & Final Status
- **Total Defects Logged:** `25` (`DEF-001` through `DEF-025`)
- **Severity Breakdown:** Critical: `7` | High: `11` | Medium: `6` | Low: `1`
- **Status Breakdown:** **Closed:** `16` | **Reopened (Partial Fix):** `1` (`DEF-018`) | **Assigned (Open):** `8` (`DEF-002`, `DEF-019`–`DEF-025`)

---

## Complete Defect Register

| Defect ID | Title | Module | Test Case ID | Discovered By | Severity | Priority | Status | Retest Result & Evidence |
|---|---|---|---|---|---|---|---|---|
| **DEF-001** | Non-standard column ordering (`image_urls JSON` after `FOREIGN KEY`/`INDEX`) in `009_schedules.sql` | Database Migrations | TC-001 | Eyuel Getachew | Medium | Medium | **Closed** | Moved `image_urls JSON` before `FOREIGN KEY`; verified clean migration |
| **DEF-002** | Live `scitech_valley` DB missing 3 repo tables (`guest_trainer_*`, `membership_freeze_requests`) + 22 legacy migration names | Database Schema | TC-001 | Eyuel Getachew | Critical | P0 | **Assigned** | Open — requires DBA schema sync on live `scitech_valley` (`3306`) |
| **DEF-003** | Write-before-authorize: `PATCH /api/promo-codes/:id/deactivate` mutates DB before Manager `branchId` check | `promo-codes` | TC-023 | Ermias Mulugeta | Critical | P0 | **Closed** | Retest PASS: returns `403` and `is_active` remains `1` (`02_rbac_and_idor_security.test.ts`) |
| **DEF-004** | `frozenDays()` adds future scheduled freeze days to `coveredThrough`, contradicting docstring spec | `memberships` | TC-024 | Frehiwot Zerihun | High | P1 | **Closed** | Retest PASS: `9/9` white-box paths pass; `100%` statement coverage (`memberships_status.whitebox.test.ts`) |
| **DEF-005** | `parseSessionEnd()` duplicates start time on single-time strings and drops `start+1h` fallback on out-of-range end | `class-bookings` | TC-031 | Frehiwot Zerihun | Medium | P2 | **Closed** | Retest PASS: `6/6` parser tests pass (`class_bookings_parsers.whitebox.test.ts`) |
| **DEF-006** | Personal 1-on-1 session privacy leak via `LOWER(ts.client_name) = LOWER(mem.first_name)` + SQL param mismatch | `class-bookings` | TC-032 | Ermias Mulugeta | Critical | P0 | **Closed** | Retest PASS: Member 2 no longer receives Member 3's private session (`02_rbac_and_idor_security.test.ts`) |
| **DEF-007** | Cross-organization IDOR in `getScheduleForStaff()` when `staffBranchId === null` (Owner sees Org B attendance) | `class-bookings` | TC-034 | Ermias Mulugeta | Critical | P0 | **Closed** | Retest PASS: Org B Owner receives `404` (`02_rbac_and_idor_security.test.ts`) |
| **DEF-008** | Branch-scoping bypass in `assertMemberInScope()` fallback allows branch-locked staff to read/write other branch body records | `body-records` | TC-019 | Ermias Mulugeta | High | P1 | **Closed** | Retest PASS: Branch 1 Manager receives `404` for Branch 2 member (`02_rbac_and_idor_security.test.ts`) |
| **DEF-009** | Cross-org IDOR in `member-profile` (`canAccessRequestedMember`, `progress-events`, `dismiss-celebration`) | `member-profile` | TC-020 | Ermias Mulugeta | Critical | P0 | **Closed** | Retest PASS: Org B Owner receives `403` (`02_rbac_and_idor_security.test.ts`) |
| **DEF-010** | TOCTOU concurrency race in `reviewFreezeRequest()` allows duplicate freeze approval (`[200, 200]`) | `memberships` | TC-027 | Frehiwot Zerihun | High | P1 | **Closed** | Retest PASS: `FOR UPDATE` yields `[200, 409]` and `1` freeze row (`03_core_modules_integration.test.ts`) |
| **DEF-011** | `memberships.controller.ts` `respondError()` returns HTTP `500` on invalid/expired promo codes | `memberships` | TC-025 | Eyuel Getachew | High | P1 | **Closed** | Retest PASS: expired promo returns `409` (`03_core_modules_integration.test.ts`) |
| **DEF-012** | Missing role/ownership guards across `organization`, `branches`, `members`, `memberships`, `trainer-requests`, `messages`, `notifications` | Multiple Backend | TC-011, TC-028, TC-035, TC-038, TC-039 | Ermias Mulugeta | Critical | P0 | **Closed** | Retest PASS: all unauthorized role/ownership calls return `403`/`404` (`02_rbac_and_idor_security.test.ts`) |
| **DEF-013** | Malformed `?weekOffset=abc` accepted as `NaN` (HTTP `200` instead of `400`) in `workout-plans` | `workout-plans` | TC-036 | Frehiwot Zerihun | Medium | P2 | **Closed** | Retest PASS: returns `400` (`03_core_modules_integration.test.ts`) |
| **DEF-014** | `app.ts` uses wildcard `cors()` ignoring configured `env.CORS_ORIGIN` | `app.ts` | TC-041 | Ermias Mulugeta | High | P1 | **Closed** | Retest PASS: respects `env.CORS_ORIGIN` allowlist (`01_auth_and_security.test.ts`) |
| **DEF-015** | Trainer profile API accepts and persists `javascript:alert(1)` in social URLs | `trainer-profile` | TC-046 | Lidet Admassu | High | P1 | **Closed** | Retest PASS: API rejects with `400`, no unsafe `<a href>` rendered (`playwright_e2e_regression.log`) |
| **DEF-016** | `MemberHome.tsx:734` "Browse All Classes" links to `/classes` (staff route) and bounces back to `/member-home` | Frontend Member | TC-044 | Lidet Admassu | High | P1 | **Closed** | Retest PASS: navigates cleanly to `/member/classes` (`playwright_e2e_regression.log`) |
| **DEF-017** | `AnalyticsCRM.tsx` displays hardcoded `'88%'` Retention and `'+2.1% vs last cycle'` | Frontend Analytics | TC-047 | Lidet Admassu | High | P1 | **Closed** | Retest PASS: replaced with dynamic `Renewal Rate` (`playwright_e2e_regression.log`) |
| **DEF-018** | Unassociated `<Label>`/`<Input>` pairs (7/8 on `Settings.tsx`) & inconsistent Add vs Edit phone validation on `Branches.tsx` | Frontend UI/A11y | TC-048, BB-EG-03 | Lidet Admassu | Medium | P2 | **Reopened** | Partial: `Branches.tsx` `9/9` BB PASS & `Settings.tsx` `htmlFor` fixed; `1` header input (`GlobalSearch`) remains unlabeled |
| **DEF-019** | `frontend` ESLint fails baseline with `124` problems (`114` errors, `10` warnings across `51/199` files) | Frontend Static | TC-051 | Frehiwot Zerihun | Medium | P2 | **Assigned** | Open — requires React hooks refactor across 51 frontend files |
| **DEF-020** | JWT stored in browser `localStorage` (`fitops.accessToken`); stateless logout (`POST /api/auth/logout` no-op) | Auth Architecture | TC-007 | Ermias Mulugeta | Medium | P2 | **Assigned** | Open — architectural enhancement (HttpOnly cookie + token revocation) |
| **DEF-021** | Mobile `offlineWorkoutStorage.ts` & `notificationStorage.ts` use `localStorage`; `authStorage.ts` stores JWT in plaintext `AsyncStorage` | Mobile Storage | TC-052 | Roba Rikita | High | P1 | **Assigned** | Open — migrate to `AsyncStorage` & `expo-secure-store` |
| **DEF-022** | Mobile PDF utilities (`receiptPdfMobile.ts`, `reportPdfMobile.ts`) interpolate unescaped strings into HTML (`document.write` / `printToFileAsync`) | Mobile Security | TC-052 | Roba Rikita | Critical | P1 | **Assigned** | Open — HTML-escape all dynamic fields before rendering |
| **DEF-023** | Mobile `AppNavigator.tsx` & `NotificationsScreen.tsx` misroute push taps & collide on `'fitops.trainerNotifs.cleared'` | Mobile Navigation | TC-052 | Roba Rikita | High | P2 | **Assigned** | Open — fix route names & scope keys by role + user ID |
| **DEF-024** | Dependency vulnerabilities (`npm audit`): `backend` (`15`: 2 critical), `frontend` (`40`: 3 critical), `mobile` (`34`: 2 critical) | Dependencies | TC-051 | Ermias Mulugeta | High | P1 | **Assigned** | Open — schedule `npm audit fix` & major dependency upgrades |
| **DEF-025** | `auth.controller.ts` reveals deactivated/on-leave status before password check & leaks `no_personal_email`/`email_mismatch` on OTP request | `auth` | TC-005, TC-009 | Ermias Mulugeta | Low | P3 | **Assigned** | Open — collapse error responses to generic messages |
