# MyGym – Module Descriptions & Source File Classification

**Document ID:** QA-PA-002  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## 1. Backend Modules (`backend/src/modules/` — 26 Modules)

| # | Module | Key Files | Responsibility |
|---|---|---|---|
| 1 | `auth` | `auth.routes.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.types.ts` | Staff & member login, `/me` verification, password change, 3-step forgot-password OTP flow with in-memory rate limiter (`3/hr/email`). |
| 2 | `organization` | `organization.routes.ts`, `organization.controller.ts`, `organization.service.ts` | Public gym info (`/public`), org settings (`name`, `currency`, `timezone`, contact, notification toggles). |
| 3 | `branches` | `branches.routes.ts`, `branches.controller.ts`, `branches.service.ts` | Branch CRUD and active/inactive status management. |
| 4 | `staff` | `staff.routes.ts`, `staff.controller.ts`, `staff.service.ts` | Staff CRUD, role-based email creation (`@owner.app`, etc.), trainer/guest-trainer specializations, deactivation & 10-day cleanup job. |
| 5 | `members` | `members.routes.ts`, `members.controller.ts`, `members.service.ts` | Member registration, profile listing enriched with active membership summary, member editing, password update, hard deletion. |
| 6 | `member-profile` | `member-profile.routes.ts`, `member-profile.controller.ts`, `member-profile.service.ts`, `progress.service.ts` | Member profile details, avatar upload/delete, target weight & BMI/goal progress computation, milestone unlocking (`10..100%`). |
| 7 | `medical` | `medical.routes.ts`, `medical.controller.ts`, `medical.service.ts`, `medical.types.ts` | Member self-managed medical info (`fitness_goals`, `notes`, `conditions`, `allergies`). |
| 8 | `body-records` | `body-records.routes.ts`, `body-records.controller.ts`, `body-records.service.ts`, `body-records.types.ts` | Staff and member body composition (with up to 10 Cloudinary photos & carry-forward display) and body measurements. |
| 9 | `packages` | `packages.routes.ts`, `packages.controller.ts`, `packages.service.ts` | Branch membership package CRUD, peak/off-peak hour windows, class access levels, active/inactive toggle. |
| 10 | `promo-codes` | `promo-codes.routes.ts`, `promo-codes.controller.ts`, `promo-codes.service.ts` | Branch promo code creation (<= 15% DB-enforced cap), validation, deactivation. |
| 11 | `memberships` | `memberships.routes.ts`, `memberships.controller.ts`, `memberships.service.ts`, `memberships.status.ts` | Pure membership status computation, assign/renew/upgrade/downgrade/freeze/cancel, freeze & renewal requests, payment listing & corrections, revenue & analytics reports, QR gate access verification. |
| 12 | `attendance` | `attendance.routes.ts`, `attendance.controller.ts`, `attendance.service.ts`, `attendance.types.ts` | Member QR scan check-in/check-out toggle, member QR retrieval, today's hourly attendance & member visit history. |
| 13 | `staff-attendance` | `staff-attendance.routes.ts`, `staff-attendance.controller.ts`, `staff-attendance.service.ts` | Staff QR token auto-issuance, scan check-in/check-out toggle, today's staff attendance records. |
| 14 | `shift-schedule` | `shift-schedule.routes.ts`, `shift-schedule.controller.ts`, `shift-schedule.service.ts` | Branch weekly shift templates (`Morning`/`Afternoon`, Mon–Sun) for trainers and receptionists; trainer personal shift view. |
| 15 | `schedules` | `schedules.routes.ts`, `schedules.controller.ts`, `schedules.service.ts` | Group class schedules CRUD, image uploads (up to 5), active trainer dropdown, push notification dispatch. |
| 16 | `class-bookings` | `class-bookings.routes.ts`, `class-bookings.controller.ts`, `class-bookings.service.ts`, `class-bookings.types.ts` | Member class/personal session feed, capacity booking + 15-seat waitlist, 30-minute cutoff cancellation + auto-promotion, staff class attendance marking. |
| 17 | `leave-requests` | `leave-requests.routes.ts`, `leave-requests.controller.ts`, `leave-requests.service.ts`, `leave-requests.types.ts` | Staff leave submission, listing, Manager/Owner approval/rejection (sets trainer status to `'On Leave'`), deletion. |
| 18 | `exercises` | `exercises.routes.ts`, `exercises.controller.ts`, `exercises.service.ts` | Seeded 171-exercise library, 16 muscle groups, custom exercise creation. |
| 19 | `workout-plans` | `workout-plans.routes.ts`, `workout-plans.controller.ts`, `workout-plans.service.ts` | Trainer workout plan CRUD, batch member assignment with history tracking, member personal plans, weekly view, day/exercise completions, streak computation. |
| 20 | `trainer-profile` | `trainer-profile.routes.ts`, `trainer-profile.controller.ts`, `trainer-profile.service.ts` | Trainer bio/philosophy/certifications/specializations/photo, assigned client roster + medical info, member branch trainer browsing. |
| 21 | `trainer-dashboard` | `trainer-dashboard.routes.ts`, `trainer-dashboard.controller.ts`, `trainer-dashboard.service.ts` | Trainer 1-on-1/class/assessment sessions CRUD and session attendance (`Present`/`Absent`). |
| 22 | `trainer-requests` | `trainer-requests.routes.ts`, `trainer-requests.controller.ts`, `trainer-requests.service.ts`, `assignment-history.service.ts` | Member trainer request & self-unassign, staff approval/decline, trainer detail & client medical info view, assignment history audit trail. |
| 23 | `trainer-performance` | `trainer-performance.routes.ts`, `trainer-performance.controller.ts`, `trainer-performance.service.ts` | Trainer KPIs: active clients, session completion, retention rate (upgrades/downgrades/churn), revenue attribution (hidden on `/me`). |
| 24 | `trainer-reviews` | `trainer-reviews.routes.ts`, `trainer-reviews.controller.ts`, `trainer-reviews.service.ts` | Member 1–5 star ratings & comments for assigned trainers, average rating recalculation on `trainer_profiles`. |
| 25 | `messages` | `messages.routes.ts`, `messages.controller.ts`, `messages.service.ts` | Member–Trainer 1-to-1 conversations, paginated messages, read receipts, unread count, push notification trigger. |
| 26 | `notifications` | `notifications.routes.ts`, `notifications.controller.ts`, `notifications.service.ts`, `push-notification.service.ts` | Live computed notifications for Staff, Trainers, and Members; notification preference toggles; Expo push token registration/removal. |

---

## 2. Frontend & Mobile Module Summary

### Frontend (`frontend/src/` — 199 files)
- **Routing & Guards:** `App.tsx`, `routes/ProtectedRoute.tsx`, `routes/PublicOnlyRoute.tsx`, `routes/RouteTitle.tsx`, `lib/permissions.ts`.
- **Auth & Contexts:** `context/AuthContext.tsx`, `BranchContext.tsx`, `ThemeContext.tsx`; `pages/auth/{Landing,Login,MemberLogin}.tsx`, `components/auth/ForgotPasswordDialog.tsx`.
- **Staff Portal (`pages/staff/` — 16 pages):** `Dashboard`, `Members`, `MemberDetail`, `Memberships`, `PaymentsBilling`, `Attendance`, `Classes`, `StaffHR`, `ReceptionTrainers`, `ReceptionTrainerDetail`, `StaffTrainerPerformance`, `AnalyticsCRM`, `Branches`, `UsersRoles`, `Settings`, `Profile`.
- **Trainer Portal (`pages/trainer/` — 10 pages):** `TrainerDashboard`, `TrainerProfile`, `TrainerClients`, `TrainerClientWorkoutPlan`, `TrainerMessages`, `TrainerWorkoutPlans`, `TrainerWorkoutPlanDetail`, `TrainerSchedule`, `TrainerAttendance`, `TrainerPerformance`.
- **Member Portal (`pages/member/` — 11 pages):** `MemberHome`, `MemberProfile`, `MemberMembership`, `MemberTrainers`, `MemberTrainerDetail`, `MemberMessages`, `MemberAttendance`, `WorkoutPlan`, `MemberClasses`, `Progress`, `MemberReport`.
- **Client Utilities (`lib/`):** `apiError.ts`, `format.ts`, `membership.ts`, `offlineWorkoutStorage.ts`, `ownerReport.ts`, `memberReport.ts`, `receiptPdf.ts`, `permissions.ts`, `utils.ts`.

### Mobile (`mobile/src/` — 77 files)
- **Navigation (`src/navigation/`):** `AppNavigator.tsx`, `MemberTabsNavigator.tsx`, `TrainerTabsNavigator.tsx`.
- **Screens (`src/screens/`):** Auth (`LandingScreen`, `MemberLoginScreen`, `TrainerLoginScreen`), Member (7 screens), Trainer (11 screens), Shared (`NotificationsScreen`).
- **Utilities & Services:** `authStorage.ts`, `offlineWorkoutStorage.ts`, `notificationStorage.ts`, `receiptPdfMobile.ts`, `reportPdfMobile.ts`, `pushNotifications.ts`.

---

## 3. Source File Classification (Phase 7 Planning)

Per project guidelines, every source file group across the **421 source files** (`145` backend, `199` frontend, `77` mobile) plus configuration/assets is classified into Categories **A–F**:

| Category | Description | Applicable Targets in MyGym | Planned Verification |
|---|---|---|---|
| **A. Unit Tests** | Pure logic, status calculators, validators, formatters, permission helpers, rate limiter, role-email helpers | `backend/src/modules/memberships/memberships.status.ts`, `member-profile/progress.service.ts`, `class-bookings/class-bookings.service.ts` (`parseSessionStart`/`End`), `utils/roleEmail.ts`, `utils/rateLimit.ts`, `utils/qrToken.ts`, `middleware/branchScope.ts`, `middleware/auth.ts`; `frontend/src/lib/{permissions,format,membership,apiError,offlineWorkoutStorage}.ts` | **Vitest** unit test suites with statement & branch coverage |
| **B. Integration Tests** | Express routes + controllers + services + MySQL database / mocked pool | All 26 backend module route/controller/service chains (`auth`, `members`, `memberships`, `promo-codes`, `branches`, `staff`, `attendance`, `staff-attendance`, `class-bookings`, `workout-plans`, `trainer-requests`, `body-records`, `messages`, `notifications`, `leave-requests`, `shift-schedule`, `schedules`, `packages`, `organization`, `medical`, `member-profile`, `trainer-profile`, `trainer-dashboard`, `trainer-performance`, `trainer-reviews`, `exercises`) + DB migration/schema checks | **Vitest + Supertest** against isolated local test MySQL instance (`127.0.0.1:3307`) |
| **C. End-to-End (E2E) Tests** | Multi-page browser workflows across roles | Web SPA portals: Landing, Staff Login, Member Login, Owner Dashboard/Branches/Packages/Promo/Settings, Receptionist Members/Memberships/Billing/QR Scan, Trainer Schedule/Clients/Workouts, Member Home/Classes/Workout/Progress/Messages, Role guard redirects | **Playwright** (Chromium headless/headed) against live Vite + Express + isolated test DB |
| **D. Static Validation** | Configs, TypeScript types, ESLint rules, SQL migration scripts | `backend/tsconfig.json`, `frontend/tsconfig*.json`, `frontend/eslint.config.js`, `frontend/package.json`, `backend/package.json`, `mobile/package.json`, `backend/src/db/migrations/*.sql`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf` | `tsc --noEmit`, `eslint . --format json`, SQL fresh-migration dry run against test MySQL |
| **E. Security & Dependency Checks** | Auth/JWT/RBAC/IDOR/XSS/SQLi/RateLimit & dependency audits | `auth.*`, `middleware/auth.ts`, `promo-codes.controller.ts`, `body-records.service.ts`, `class-bookings.service.ts`, `member-profile.controller.ts`, `notifications.controller.ts`, `messages.controller.ts`, `TrainerProfile.tsx`, `receiptPdfMobile.ts`, `package-lock.json` | Custom security API test suite + `npm audit` (where reachable) + XSS payload checks |
| **F. Non-Executable / Out-of-Runtime** | Assets, fonts, CSS, static images, markdown docs, uncompiled native Android/Gradle artifacts (no Android emulator/device runtime) | `README.md`, `MOBILE_SETUP.md`, `frontend/src/components/ui/*` (presentational shadcn wrappers), `mobile/assets/*`, `mobile/android/*`, `frontend/public/*`, `.gitignore`, `.env.example` | Excluded from forced unit tests; mobile static inspection + `mobile/src` logic inspection documented |
