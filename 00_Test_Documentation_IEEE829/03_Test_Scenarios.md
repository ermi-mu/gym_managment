# MyGym – Test Scenarios

**Document ID:** QA-TSC-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

| Scenario ID | Module | Requirement ID | Scenario Description | Testing Type |
|---|---|---|---|---|
| **TS-001** | Database & Migrations | NFR-011 | Fresh MySQL 8.0 schema initialization across migrations `001`–`031` | Integration / Static |
| **TS-002** | Auth (Staff & Member) | FR-001, FR-002 | Valid, invalid, inactive, Guest Trainer, On-Leave, and role-domain-mismatched login | Functional / Black-Box |
| **TS-003** | Auth (Password & OTP) | FR-003, FR-004, NFR-004 | Password change, 3-step forgot-password OTP flow, rate limiting (`3/hr`), 5-attempt OTP lockout | Security / Integration |
| **TS-004** | Auth & JWT Security | NFR-001, NFR-002 | Missing/malformed/expired JWT rejection, staff vs member token separation, logout behavior | Security |
| **TS-005** | Organization & Branches | FR-005, FR-006, NFR-002 | Public org fetch, Owner branch CRUD & status toggle, RBAC restriction on non-Owner roles | Integration / Security |
| **TS-006** | Staff & Role Hierarchy | FR-007, NFR-002 | Staff creation with role-email validation, Manager branch lock, trainer deactivation unassign | Integration / Black-Box |
| **TS-007** | Shift Schedule & Leave | FR-008, FR-009 | Weekly shift validation (`validateWeek` conflict checks), leave submission & approval | Unit / Integration |
| **TS-008** | Members & Medical | FR-010, FR-011, NFR-002 | Member registration, duplicate email/phone rejection, medical info CRUD, role restriction | Black-Box / Security |
| **TS-009** | Body Records & Progress | FR-012 | Body composition/measurement logging, BMI & progress % calculation, milestone unlocks, branch scope check | White-Box / Security |
| **TS-010** | Packages & Promo Codes | FR-013, FR-014, NFR-002 | Peak hours overlap validation, promo code 15% cap BVA, Manager cross-branch deactivation guard | Black-Box / Security |
| **TS-011** | Membership Status Engine | FR-015, NFR-010 | Pure `computeMembershipStatus` state transitions (`active`, `frozen`, `expired`, `cancelled`) & freeze extension | White-Box / Unit |
| **TS-012** | Memberships & Billing | FR-015, FR-016, FR-017 | Assign, renew, upgrade, downgrade, freeze (15/30d), cancel, freeze/renewal requests, payment correction, RBAC | Integration / Concurrency |
| **TS-013** | QR Access & Attendance | FR-018, FR-019 | Member & Staff QR check-in/check-out toggle, expired/frozen/peak-hour gate denial, today metrics | Integration / Black-Box |
| **TS-014** | Group Classes & Bookings | FR-020, FR-021 | Class creation, `parseSessionStart`/`End`, seat booking, 15-slot waitlist, 30-min cancel cutoff + promotion | White-Box / Integration |
| **TS-015** | Trainer Requests & Profiles | FR-022, FR-023 | Member trainer request, approval/decline, self-unassign, social link XSS check, client medical leak check | Integration / Security |
| **TS-016** | Exercises & Workout Plans | FR-025, FR-026 | Exercise library browsing, trainer plan CRUD & batch assign, member personal plan, weekly streak | Integration / White-Box |
| **TS-017** | Trainer Sessions & KPIs | FR-024, FR-027 | Trainer 1-on-1 session CRUD, session attendance, member 1–5 star review BVA, retention/KPI report | Black-Box / Integration |
| **TS-018** | Messaging & Notifications | FR-028, FR-029 | Member–Trainer chat send/read/unread, non-Trainer role guard check, push token ownership, live feeds | Integration / Security |
| **TS-019** | Web UI, E2E & Responsive | NFR-008, NFR-012, NFR-013 | Web portals across roles, MemberHome `/classes` link, forms, error display, desktop & mobile viewport layout | E2E / Manual |
| **TS-020** | Performance & Static Quality | NFR-006, NFR-007, NFR-014 | API latency benchmarks, 20-user concurrency, ESLint, `tsc --noEmit`, `npm audit` | Performance / Static |
| **TS-021** | Mobile App Verification | NFR-001, NFR-016 | Mobile auth storage, offline storage persistence, PDF HTML injection, push routing (runtime blocked) | Static / Blocked |
