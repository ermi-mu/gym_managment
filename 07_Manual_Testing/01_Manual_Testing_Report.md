# Manual Testing Report

**Document ID:** QA-MT-001  
**Project:** MyGym – Gym Management System  
**Primary Testers:** Lidet Admassu (Frontend/UI-UX), Roba Rikita (Manual/Functional/Acceptance)  
**Independent Reviewers:** Eyuel Getachew, Ermias Mulugeta  
**Environment:** Web SPA (`http://127.0.0.1:5174` / Google Chrome `158.0.8127.36` on Linux, Viewports `1280x800` & `375x812`) + Isolated Backend (`http://127.0.0.1:4001`, MySQL `3307`)  
**Date:** 2026-12-30  

---

## 1. Manual Functional, UI/UX, Responsive & Acceptance Test Log

| Manual ID | TC ID | Tester | Role / Portal | Test Area & Steps | Expected Result | Actual Result | Status (Initial -> Retest) | Screenshot Evidence |
|---|---|---|---|---|---|---|---|---|
| **MT-001** | E2E-LANDING | Lidet Admassu | Public (`/`) | Load Landing page at `1280x800` and `375x812`; verify hero, organization contact info, login portals, horizontal scroll | Zero horizontal overflow (`scrollWidth <= clientWidth`), zero console/page errors | `1280x800` overflow=`false`, `375x812` overflow=`false`, `0` console/page errors | **PASS** | `06_Automated_Testing/screenshots/01_landing_desktop.png`, `07_Manual_Testing/screenshots/01_landing_mobile_375.png` |
| **MT-002** | BB-UC-01 | Roba Rikita | Staff Auth (`/login`) | Enter `qaowner@owner.app` + wrong password `WrongPass!99`, click Sign in | Inline/toast `"Invalid email or password"` shown; stays on `/login` | Toast `"Invalid email or password"` rendered cleanly | **PASS** | `04_Black_Box_Testing/screenshots/01_login_invalid_error.png` |
| **MT-003** | TC-043 | Roba Rikita | Owner (`/dashboard`) | Sign in as Owner -> verify sidebar navigation, branch switcher, revenue trend & peak hours cards | Redirects to `/dashboard`, Owner links visible, zero console errors | Landed on `/dashboard`; all Owner KPI cards rendered cleanly | **PASS** | `06_Automated_Testing/screenshots/02_owner_dashboard.png` |
| **MT-004** | TC-045 | Roba Rikita | Receptionist (`/members`, `/billing`) | Sign in as Receptionist -> open `/members` directory and `/billing` ledger | Receptionist-scoped portals load cleanly; admin-only items hidden | Both portals rendered cleanly with branch-scoped data | **PASS** | `06_Automated_Testing/screenshots/03_recep_members.png`, `04_recep_billing.png` |
| **MT-005** | TC-043 / TC-046 | Lidet Admassu | Trainer (`/trainer`, `/trainer/profile`) | Sign in as Trainer -> verify `/trainer` dashboard; attempt saving `javascript:alert(1)` as LinkedIn URL | Redirects to `/trainer`; unsafe `javascript:` URL rejected | Initial: `PUT` returned `200` & React rendered blocked `javascript:` anchor (`DEF-015`). Retest: API returned `400`, no unsafe `<a>` rendered | **FAIL -> PASS** | `06_Automated_Testing/screenshots/05_trainer_dashboard.png`, `06_trainer_profile_xss.png` |
| **MT-006** | TC-044 | Lidet Admassu | Member (`/member-home`) | Sign in as Member -> click `"Browse All Classes"` on Today's Schedule card | Navigates to `/member/classes` | Initial: Linked to `/classes`, bounced back to `/member-home` (`DEF-016`). Retest: Navigates to `/member/classes` | **FAIL -> PASS** | `06_Automated_Testing/screenshots/07_member_home.png`, `07_Manual_Testing/screenshots/04_member_classes.png` |
| **MT-007** | TC-047 | Lidet Admassu | Owner (`/analytics`, `/branches`) | Inspect AnalyticsCRM Retention card & Branches Add/Edit dialogs | Real DB-derived renewal/retention metric; consistent Add/Edit form rules | Initial: Hardcoded `"88%"` & `"+2.1% vs last cycle"` (`DEF-017`), Add Phone optional vs Edit Phone required (`DEF-018`). Retest: Real `"Renewal Rate"` (`N/A` / computed %) & consistent Phone required (`true`/`true`) | **FAIL -> PASS** | `07_Manual_Testing/screenshots/02_analytics_crm.png`, `04_Black_Box_Testing/screenshots/03_add_branch_dialog.png`, `04_edit_branch_dialog.png` |
| **MT-008** | TC-048 | Lidet Admassu | Owner (`/settings`) | Inspect `<label for>` associations across 8 visible inputs on Company Settings page | Every visible `<input>` has an associated `<label>` or `aria-label` | Initial: `7` of `8` inputs unlabeled (`DEF-018`). Retest: `6` Settings inputs fixed (`htmlFor`/`id`); `1` header input (`GlobalSearch`) remains unlabeled | **FAIL (Partial Fix)** | `07_Manual_Testing/screenshots/03_settings_a11y.png` |
| **MT-009** | TC-049 | Roba Rikita | Member Acceptance (`/member-home`, `/member/classes`, `/member-workout`) | Walk through Member Home (`375x812`), Classes page, and Workout Plan page | Responsive mobile layout (`overflow=false`), classes & workout sections usable | `MemberHome` `375x812` overflow=`false`, `0` unlabeled inputs on mobile home, Classes & Workout views usable | **PASS** | `07_Manual_Testing/screenshots/04_member_classes.png`, `05_member_workout.png`, `06_member_home_mobile_375.png` |
| **MT-010** | TC-052 | Roba Rikita | Mobile App (`mobile/`) | Attempt mobile runtime check & inspect mobile screens/storage/navigation | Verify Android/Expo runtime & mobile flows | **Blocked** for runtime (`mobile/node_modules` absent, no emulator/device). Static inspection logged `DEF-021`, `DEF-022`, `DEF-023` | **BLOCKED (Runtime)** | Code audit evidence in `mobile/src/` |

---

## 2. Cross-Browser & Usability Observations
- **Browser Tested:** Google Chrome `158.0.8127.36` (Playwright Chromium engine) at Desktop (`1280x800`) and Mobile (`375x812`). Firefox/WebKit engines were not installed on the host and are noted as cross-browser limitations.
- **Usability & Accessibility Notes:**
  - Dark-mode contrast (`#CFF721` primary lime on `#121214`/`#1E1E22` surfaces) and toast notifications (`sonner`) provide clear immediate feedback for invalid login and form errors.
  - Remaining accessibility improvement (`DEF-018` partial): `GlobalSearch` input in `DashboardLayout` and unlabeled `<select>` controls on `PaymentsBilling.tsx` / `Classes.tsx` should add explicit `aria-label` attributes.
