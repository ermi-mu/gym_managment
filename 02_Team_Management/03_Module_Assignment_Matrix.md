# Module Assignment & Independent Peer Review Matrix

**Document ID:** QA-TM-003  
**Policy:** Every critical module has (1) a **Primary Tester**, (2) an **Independent Reviewer**, (3) **Automated Testing** (where technically appropriate), and (4) **Manual Testing**. No module is verified by a single tester alone.

| Application Module | Criticality | Primary Tester | Independent Reviewer | Automated Testing Scope | Manual Testing Scope |
|---|---|---|---|---|---|
| **Auth, JWT & Password OTP** | Critical | Ermias Mulugeta | Frehiwot Zerihun | Vitest (`roleEmail`, `rateLimit`) + Supertest auth/OTP + Playwright login | Manual invalid/deactivated/OTP console verification |
| **Database Migrations & Schema** | Critical | Eyuel Getachew | Ermias Mulugeta | Fresh MySQL `3307` migration run + FK/CHECK checks | Schema drift diff vs `scitech_valley` |
| **Organization & Branches** | High | Eyuel Getachew | Roba Rikita | Supertest RBAC & CRUD tests | Manual Add vs Edit Branch form validation (`Branches.tsx`) |
| **Staff, Shifts & Leave** | High | Eyuel Getachew | Ermias Mulugeta | Vitest (`validateWeek`) + Supertest staff/leave tests | Manual `StaffHR` & `UsersRoles` role hierarchy check |
| **Members & Medical Info** | Critical | Eyuel Getachew | Roba Rikita | Supertest CRUD, duplicate check & RBAC + Playwright | Manual member registration & detail screen check |
| **Body Records & Progress** | High | Frehiwot Zerihun | Ermias Mulugeta | Vitest (`progress.service`) + Supertest branch-scope check | Manual progress bar & weight update check |
| **Packages & Promo Codes** | Critical | Roba Rikita | Ermias Mulugeta | Supertest BVA (`0..15.01%`) & cross-branch guard | Manual package/promo UI entry & receipt check |
| **Memberships & Billing** | Critical | Eyuel Getachew | Roba Rikita | Vitest (`memberships.status` CFG) + Supertest lifecycle/concurrency + Playwright | Manual lifecycle state transitions & PDF receipt |
| **QR Access & Attendance** | Critical | Eyuel Getachew | Roba Rikita | Supertest scan toggle, peak-hours & denied gate | Manual Member QR view & Attendance timezone/branch check |
| **Classes & Class Bookings** | Critical | Frehiwot Zerihun | Ermias Mulugeta | Vitest (`parseSessionStart/End` CFG) + Supertest waitlist/cutoff/IDOR | Manual MemberHome `/classes` link & booking UI |
| **Workout Plans & Exercises** | High | Frehiwot Zerihun | Roba Rikita | Vitest (`offlineWorkoutStorage`) + Supertest plan/streak | Manual Trainer workout creation & Member toggle |
| **Trainer Requests, Profiles & Reviews** | High | Ermias Mulugeta | Lidet Admassu | Supertest request/review BVA + XSS `javascript:` URL check | Manual Trainer profile social link & browse UI |
| **Messaging & Notifications** | High | Ermias Mulugeta | Lidet Admassu | Supertest role guard & push-token ownership tests | Manual Member–Trainer chat & notification bell |
| **Frontend Web UI/UX & Analytics** | High | Lidet Admassu | Roba Rikita | ESLint + `tsc --noEmit` + Playwright E2E | Manual responsive (`1280x800` / `375x812`), a11y & Analytics check |
| **Mobile App (`mobile/src/`)** | Medium | Roba Rikita | Lidet Admassu | Static code/security audit & `npm audit` | Runtime marked `Blocked` (no emulator/`node_modules`); static review |
