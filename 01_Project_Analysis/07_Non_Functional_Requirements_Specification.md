# MyGym – Non-Functional Requirements Specification (NFRS)

**Document ID:** QA-NFRS-001  
**Project:** MyGym – Gym Management System  
**Standard Alignment:** ISO/IEC 9126 Quality Model  
**Date:** 2026-12-30  

| Req ID | Category | Requirement Specification | Target Metric / Acceptance Criteria |
|---|---|---|---|
| **NFR-001** | Security – Auth | Passwords shall be hashed using `bcrypt` and never returned in any API payload; JWTs shall require `env.JWT_SECRET` and expire (`8h`). | 0 plaintext passwords in DB/API; invalid/expired JWTs rejected with `401`. |
| **NFR-002** | Security – RBAC | Every privileged or branch-scoped endpoint shall enforce role authorization and branch/organization isolation server-side (not solely in UI). | Cross-role, cross-branch, and cross-org requests rejected with `403` or `404`. |
| **NFR-003** | Security – Input/Injection | All SQL queries shall use parameterized placeholders (`?`); request payloads shall be validated with Zod; user-supplied URLs/HTML shall be sanitized against XSS. | 0 SQLi vulnerabilities; malformed inputs return `400`; `javascript:` URLs rejected. |
| **NFR-004** | Security – Rate Limiting | Password recovery OTP requests and OTP verification shall resist brute-force abuse. | `forgot-password/request` capped at 3/hr/email (`429`); `verify-otp` capped at 5 attempts. |
| **NFR-005** | Security – Headers & CORS | HTTP responses shall include Helmet security headers; CORS shall restrict origins to `env.CORS_ORIGIN`. | `helmet` headers present; untrusted origins blocked in production config. |
| **NFR-006** | Performance – API Latency | Standard read/write REST endpoints shall respond rapidly under normal load. | Median API response `< 150 ms`; 95th percentile `< 500 ms`. |
| **NFR-007** | Performance – Concurrency | System shall handle concurrent users (e.g., 20 simultaneous auth/read/booking requests) without crashes, deadlocks, or 5xx spikes. | 0 unhandled 5xx errors; consistent state under concurrent bookings/scans. |
| **NFR-008** | Performance – Frontend Load | SPA initial route and authenticated dashboards shall load and render cleanly without console errors. | Page load `< 2000 ms` on localhost; 0 uncaught runtime exceptions. |
| **NFR-009** | Reliability – Transactions | Multi-step financial/state mutations (membership changes, freeze/renewal approvals, class waitlist promotion, QR scan toggles) shall execute atomically. | No partial DB writes or duplicate active states under concurrent requests. |
| **NFR-010** | Reliability – Timezone | Business date/time rules (membership expiry, peak hours, class booking 30-min cutoff, daily attendance) shall compute consistently in `Africa/Addis_Ababa` (`UTC+03:00`). | Date boundary calculations invariant across server host timezones. |
| **NFR-011** | Data Integrity | Database foreign keys, `UNIQUE` constraints, and `CHECK` constraints shall enforce valid domain states without silent data loss on parent deletion. | 100% clean migration execution on fresh MySQL 8.0; no orphan records. |
| **NFR-012** | Usability & Accessibility | Forms shall display clear validation errors, associate `<label>` elements with inputs, support keyboard navigation, and avoid misleading or silent failures. | Meaningful inline/toast errors on all 4xx/5xx; accessible labels on controls. |
| **NFR-013** | Responsiveness | Web SPA shall render without horizontal overflow or clipped controls across desktop (`1280x800`) and mobile (`375x812`) viewports. | All core workflows usable at desktop and mobile breakpoints. |
| **NFR-014** | Maintainability – Static Quality | TypeScript compilation (`tsc --noEmit`) and ESLint (`npm run lint`) shall pass with zero errors. | `tsc` exit `0`; ESLint `0` errors across frontend/backend. |
| **NFR-015** | Maintainability – Testability | Core business logic shall be modular, pure where possible, and covered by automated unit, integration, and E2E tests. | Automated suite runnable via single command; >= 80% coverage on targeted critical units. |
| **NFR-016** | Portability & Offline | Web and mobile workout tracking shall gracefully handle offline/network interruptions without corrupting cached plans for wrong weeks. | Offline queue replays safely only for transient network failures on current week. |
