# MyGym – Requirements Traceability Matrix (RTM)

**Document ID:** QA-RTM-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

| Req ID | Requirement Summary | Module(s) | Test Scenario(s) | Test Case ID(s) | Testing Method(s) | Status (Pre-Execution) |
|---|---|---|---|---|---|---|
| **FR-001** | Staff login, role email & inactive/Guest/leave blocks | `auth` | TS-002 | TC-002, TC-003, TC-004, TC-005, TC-010, TC-043 | Unit, Integration, Black-Box, E2E | Not Executed |
| **FR-002** | Member login & birthday flags | `auth` | TS-002 | TC-006, TC-043 | Integration, E2E | Not Executed |
| **FR-003** | Authenticated password change | `auth` | TS-003 | TC-008 | Black-Box (BVA), Integration | Not Executed |
| **FR-004** | 3-step forgot-password OTP recovery | `auth` | TS-003 | TC-009 | Security, Integration | Not Executed |
| **FR-005** | Organization public & settings endpoints | `organization` | TS-005 | TC-011 | Security, Integration | Not Executed |
| **FR-006** | Branch CRUD & status toggle | `branches` | TS-005 | TC-011, TC-012, TC-047 | Integration, Black-Box, Manual | Not Executed |
| **FR-007** | Staff CRUD, role hierarchy & deactivation cleanup | `staff` | TS-006 | TC-013, TC-014 | Security, Integration | Not Executed |
| **FR-008** | Branch weekly shift templates & trainer view | `shift-schedule` | TS-007 | TC-015 | White-Box, Black-Box, Integration | Not Executed |
| **FR-009** | Staff leave requests & Trainer On-Leave state | `leave-requests` | TS-007 | TC-016 | Integration | Not Executed |
| **FR-010** | Member registration, directory, update, delete | `members` | TS-008 | TC-017, TC-045 | Integration, Security, E2E | Not Executed |
| **FR-011** | Member profile, avatar, medical info | `member-profile`, `medical` | TS-008, TS-009 | TC-018, TC-021 | Integration, White-Box | Not Executed |
| **FR-012** | Body records, BMI, progress % & milestones | `body-records`, `member-profile` | TS-009 | TC-018, TC-019, TC-020 | White-Box, Security | Not Executed |
| **FR-013** | Membership packages & peak hours validation | `packages` | TS-010 | TC-022 | Black-Box, Security | Not Executed |
| **FR-014** | Promo codes (<=15% cap) & branch deactivation | `promo-codes` | TS-010 | TC-023 | Black-Box (BVA), Security | Not Executed |
| **FR-015** | Membership lifecycle (assign/renew/change/freeze/cancel) | `memberships` | TS-011, TS-012 | TC-024, TC-025, TC-026, TC-028, TC-045 | White-Box, State, Integration, E2E | Not Executed |
| **FR-016** | Member freeze & renewal requests + approval | `memberships` | TS-012 | TC-027 | Integration, Concurrency | Not Executed |
| **FR-017** | Payment ledger, correction & PDF receipt | `memberships`, `receiptPdf` | TS-012, TS-019 | TC-025, TC-028, TC-045, TC-049 | Integration, Security, E2E, Manual | Not Executed |
| **FR-018** | Member QR pass, peak-hour check & scan attendance | `attendance`, `memberships` | TS-013 | TC-029, TC-030, TC-049 | Integration, Black-Box, Manual | Not Executed |
| **FR-019** | Staff QR pass & attendance scan toggle | `staff-attendance` | TS-013 | TC-029 | Integration | Not Executed |
| **FR-020** | Group class schedules CRUD | `schedules` | TS-014, TS-019 | TC-047 | Manual, Integration | Not Executed |
| **FR-021** | Class booking, 15-waitlist, 30-min cancel & attendance | `class-bookings` | TS-014 | TC-031, TC-032, TC-033, TC-034, TC-044, TC-049 | White-Box, Integration, Security, E2E, Manual | Not Executed |
| **FR-022** | Trainer profile, specializations, client roster | `trainer-profile` | TS-015 | TC-035, TC-046 | Integration, Security, E2E | Not Executed |
| **FR-023** | Trainer requests, approval & unassign | `trainer-requests` | TS-015 | TC-035 | Integration, Security | Not Executed |
| **FR-024** | Trainer 1-on-1 sessions & session attendance | `trainer-dashboard` | TS-017 | TC-032 | Integration | Not Executed |
| **FR-025** | Exercise library & trainer workout plans | `exercises`, `workout-plans` | TS-016 | TC-036 | Integration | Not Executed |
| **FR-026** | Member personal plans, completions & streak | `workout-plans` | TS-016 | TC-036, TC-042, TC-049 | White-Box, Integration, Manual | Not Executed |
| **FR-027** | Trainer 1–5 reviews & KPI performance | `trainer-reviews`, `trainer-performance` | TS-017 | TC-037 | Black-Box (BVA), Integration | Not Executed |
| **FR-028** | Member–Trainer direct messaging | `messages` | TS-018 | TC-038 | Integration, Security | Not Executed |
| **FR-029** | Live notifications, preferences & Expo push tokens | `notifications` | TS-018 | TC-039 | Security, Black-Box | Not Executed |
| **FR-030** | Revenue, analytics summary & PDF reports | `memberships`, `AnalyticsCRM` | TS-019, TS-020 | TC-040, TC-047, TC-049 | Integration, Manual | Not Executed |
| **NFR-001** | Password hashing, JWT separation & token storage | `auth`, `frontend`, `mobile` | TS-004, TS-021 | TC-007, TC-052 | Security, Static | Not Executed |
| **NFR-002** | Server-side RBAC, branch & org isolation | All 26 modules | TS-004..018 | TC-011, TC-013, TC-017, TC-019, TC-020, TC-023, TC-028, TC-032, TC-034, TC-035, TC-038, TC-039 | Security, Integration | Not Executed |
| **NFR-003** | SQLi resistance, Zod validation, XSS protection | Backend, Web, Mobile | TS-015, TS-020, TS-021 | TC-041, TC-046, TC-052 | Security, E2E, Static | Not Executed |
| **NFR-004** | OTP request rate-limit & attempt lockout | `auth` | TS-003 | TC-009, TC-010 | Unit, Security | Not Executed |
| **NFR-005** | Helmet headers & CORS origin enforcement | `app.ts` | TS-020 | TC-041 | Security | Not Executed |
| **NFR-006** | API response latency (`p50 < 150ms`, `p95 < 500ms`) | Backend API | TS-020 | TC-050 | Performance | Not Executed |
| **NFR-007** | Concurrent user stability (20x parallel) | Backend API | TS-012, TS-020 | TC-027, TC-050 | Performance, Concurrency | Not Executed |
| **NFR-008** | SPA page load & 0 console exceptions | Web SPA | TS-019 | TC-043 | E2E (Playwright) | Not Executed |
| **NFR-009** | Transactional atomicity on state mutations | `memberships`, `class-bookings` | TS-012, TS-014 | TC-027, TC-033 | Integration, Concurrency | Not Executed |
| **NFR-010** | Addis Ababa (`+03:00`) timezone consistency | `memberships.status`, `database` | TS-011, TS-013 | TC-024, TC-030 | White-Box, Black-Box | Not Executed |
| **NFR-011** | Clean MySQL 8.0 migrations & FK integrity | `db/migrations` | TS-001 | TC-001 | Integration, Static | Not Executed |
| **NFR-012** | Form validation, labels & error messages | Web SPA | TS-019 | TC-044, TC-047, TC-048 | Manual, E2E | Not Executed |
| **NFR-013** | Responsive desktop & mobile web layouts | Web SPA | TS-019 | TC-048 | Manual | Not Executed |
| **NFR-014** | Zero TS & ESLint errors, dependency audit | `backend`, `frontend`, `mobile` | TS-020 | TC-051 | Static Analysis | Not Executed |
| **NFR-015** | Automated test coverage >= 80% on critical units | Test suite | TS-011, TS-014, TS-019 | TC-010, TC-018, TC-024, TC-031, TC-042 | White-Box / Coverage | Not Executed |
| **NFR-016** | Offline workout cache & mobile persistence | `frontend`, `mobile` | TS-019, TS-021 | TC-042, TC-052 | Unit, Static | Not Executed |
