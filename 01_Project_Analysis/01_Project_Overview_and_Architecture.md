# MyGym – Project Analysis Report: Overview, System Architecture & Technology Stack

**Document ID:** QA-PA-001  
**Project:** MyGym – Gym Management System  
**Branch:** `qa-testing` (clean backup preserved at `/home/ermi/gym_managment_qa_backup`)  
**Prepared By:** QA Engineering Team (Lead: Ermias Mulugeta)  
**Date:** 2026-12-30  

---

## 1. Project Overview

**MyGym** (internally carrying legacy `FitOps` / `SciGym` / `Scitech Gym` identifiers in UI storage keys and default fallback strings) is a multi-branch, multi-role Gym Management System consisting of three client/server sub-projects:

1. **Backend REST API (`backend/`)** — Node.js + Express 5 + TypeScript service connecting to a MySQL 8.0 relational database (`mysql2/promise`), handling authentication, branch-scoped RBAC, member & staff operations, membership lifecycle & billing, QR gate access control, group class scheduling & waitlisted bookings, workout plans, body composition tracking, trainer performance analytics, direct messaging, and derived/push notifications.
2. **Web Application (`frontend/`)** — React 19 + TypeScript + Vite 8 single-page application (SPA) styled with Tailwind CSS v4 and Radix/shadcn UI primitives. Provides dedicated portals for **Staff** (`Owner`, `Manager`, `Receptionist`), **Trainers**, and **Members**, plus client-side PDF generation (`jsPDF`) for invoices/receipts and progress/analytics reports.
3. **Mobile Application (`mobile/`)** — React Native (0.86) + Expo (~57.0) + NativeWind v4 cross-platform application targeting Android, iOS, and Web for **Members** and **Trainers**, including offline workout caching, push notification registration (`expo-notifications`), and HTML-based PDF printing (`expo-print`).

---

## 2. System Architecture

MyGym follows a **three-tier client–server architecture** with stateless JWT bearer authentication:

```
┌───────────────────────────────┐     ┌──────────────────────────────────┐
│     Web SPA (frontend/)       │     │     Mobile App (mobile/)         │
│  React 19 + Vite 8 + Tailwind │     │  Expo 57 + RN 0.86 + NativeWind  │
│  Staff / Trainer / Member UI  │     │  Member & Trainer Portals        │
└──────────────┬────────────────┘     └────────────────┬─────────────────┘
               │ HTTPS/HTTP REST + Bearer JWT          │ HTTP REST + Bearer JWT
               └──────────────────┬────────────────────┘
                                  ▼
               ┌───────────────────────────────────────┐
               │       Backend API (backend/)          │
               │   Express 5.2.1 + TypeScript 5.4      │
               │   Helmet + CORS + Multer + Zod 4.4    │
               │   26 Domain Modules + 24h Cleanup Job │
               └──────────┬──────────────┬─────────────┘
                          │              │
         ┌────────────────┘              └───────────────────┐
         ▼                                                   ▼
┌─────────────────────┐                         ┌────────────────────────┐
│   MySQL 8.0 DB      │                         │  External Integrations │
│   52 live tables    │                         │  - Cloudinary (photos) │
│   UTC+03:00 tz      │                         │  - SMTP / Nodemailer   │
│   (Addis Ababa)     │                         │  - Expo Push Service   │
└─────────────────────┘                         └────────────────────────┘
```

### Architectural Characteristics Observed in Source Code
- **Authentication & Session Model:** Stateless JWTs signed with `HS256` (`jsonwebtoken` 9.0.3, default `8h` expiry via `JWT_EXPIRES_IN`). No server-side token blocklist exists; `POST /api/auth/logout` is a stateless no-op (`backend/src/modules/auth/auth.controller.ts:81-83`).
- **Two Token Audiences:**
  - *Staff JWT* (`isMember` omitted/false): Checked by `requireAuth` (`backend/src/middleware/auth.ts:6-33`).
  - *Member JWT* (`isMember: true`): Checked by `requireMemberAuth` (`backend/src/middleware/auth.ts:62-89`).
  - *Shared endpoints*: Checked by `requireAnyAuth` (`backend/src/middleware/auth.ts:37-60`).
- **Multi-Branch Scoping:** `effectiveBranchId()` (`backend/src/middleware/branchScope.ts:3-13`) locks branch-assigned staff (`branchId != null`) to their token's branch, while allowing `Owner` (`branchId === null`) to filter via `?branchId=` or view all branches.
- **Timezone Normalization:** All gym business logic and DB connections standardize on Addis Ababa wall-clock time (`+03:00`, no DST) via `pool.on('connection', ... SET time_zone = '+03:00')` (`backend/src/config/database.ts:6-21`) and `GYM_UTC_OFFSET_MS` (`backend/src/modules/memberships/memberships.status.ts:55`).
- **Background Jobs:** `startBackgroundJobs()` (`backend/src/jobs/index.ts:7-15`) runs `runTrainerCleanup()` immediately on app import/boot and every 24 hours via `setInterval` to purge trainers deactivated > 10 days earlier.
- **Frontend State & Transport:** Mixed API client (`axios` in 8 modules, `fetch` wrapper `src/api/http.ts` in `auth.ts` and `workoutPlans.ts`). Auth tokens are stored in `localStorage` (`fitops.accessToken`).

---

## 3. Technology Stack

| Layer | Technology / Library | Version (from `package.json`) | Purpose |
|---|---|---|---|
| **Backend Runtime** | Node.js | v24.18.0 (host runtime) | JavaScript/TypeScript execution |
| **Backend Framework** | Express | `^5.2.1` | HTTP routing & async error forwarding |
| **Backend Language** | TypeScript | `^5.4.5` | Static typing (`strict: true`) |
| **Database Driver** | `mysql2` | `^3.22.5` | Connection pool & prepared statements |
| **Database Engine** | MySQL | `8.0.46-0ubuntu0.24.04.6` | Relational persistence (`InnoDB`) |
| **Validation** | `zod` | `^4.4.3` | Request body & param schema validation |
| **Security & Auth** | `bcrypt`, `jsonwebtoken`, `helmet`, `cors` | `^6.0.0`, `^9.0.3`, `^8.2.0`, `^2.8.6` | Password hashing, JWT signing, headers, CORS |
| **Uploads & Media** | `multer`, `cloudinary`, `multer-storage-cloudinary` | `^2.2.0`, `^1.41.3`, `^4.0.0` | Multipart image upload (10 MB cap) |
| **Email** | `nodemailer` | `^9.0.3` | Forgot-password 4-digit OTP delivery (console fallback) |
| **Frontend Framework** | React + React DOM | `^19.2.7` | Component UI rendering |
| **Frontend Build** | Vite + `@vitejs/plugin-react` | `^8.1.1` / `^6.0.3` | Bundler, HMR, code splitting |
| **Frontend Routing** | `react-router-dom` | `^7.18.1` | Client-side routing & role guards |
| **Frontend Styling** | Tailwind CSS + Radix UI + shadcn + Lucide | `^4.3.2` / `^1.6.1` / `^4.12.0` / `^1.23.0` | Responsive dark/light UI components |
| **Charts / QR / PDF** | `recharts`, `react-qr-code`, `jspdf`, `jspdf-autotable` | `^3.8.0`, `^2.2.0`, `^4.2.1`, `^5.0.8` | Analytics charts, QR pass, PDF invoices & reports |
| **Frontend Linter** | ESLint + `typescript-eslint` + `eslint-plugin-react-hooks` | `^10.6.0`, `^8.62.0`, `^7.1.1` | Static code analysis (124 baseline findings) |
| **Mobile Framework** | Expo + React Native + React | `~57.0.11` / `0.86.2` / `19.2.3` | Cross-platform mobile app |
| **Mobile Navigation** | `@react-navigation/native`, `native-stack`, `bottom-tabs` | `^7.3.14` / `^7.18.6` / `^7.18.14` | Auth, Member, and Trainer navigation |
| **Mobile Native APIs** | `expo-notifications`, `expo-print`, `expo-sharing`, `expo-image-picker`, `async-storage` | `~57.x` / `^3.1.1` | Push notifications, PDF print, storage |

---

## 4. Existing Automated Tests & Baseline Health

| Sub-Project | Existing Test Runner / Suites | TypeScript (`tsc --noEmit`) | ESLint Baseline |
|---|---|---|---|
| `backend/` | `"test": "jest"` placeholder in `package.json:11`; **0 test files, no Jest installed** | **PASS** (exit 0) | No `eslint.config.*` configured |
| `frontend/` | **None** (no test script, no Vitest/Playwright installed) | **PASS** (exit 0) | **FAIL** — 124 problems (114 errors, 10 warnings across 51/199 files) |
| `mobile/` | **None** (no test script, `node_modules` not installed on host) | **NOT EXECUTED** (missing `mobile/node_modules`) | Not configured |
