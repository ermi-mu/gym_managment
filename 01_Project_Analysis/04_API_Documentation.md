# MyGym – Complete API Documentation

**Document ID:** QA-PA-004  
**Base URL:** `http://localhost:4000` (configurable via `PORT` in `backend/.env`)  
**Total Endpoints:** **147** (`GET /health` + **146** module endpoints across 26 modules, plus static `/uploads`)  

---

## Global Middleware & Conventions (`backend/src/app.ts`)
- `helmet({ crossOriginResourcePolicy: false })`
- `cors()` *(Note: ignores `env.CORS_ORIGIN`, enabling wildcard CORS)*
- `express.json()`
- Global error handler returning JSON for `multer.MulterError` (`LIMIT_FILE_SIZE` -> `400`, 10 MB max) and `err.status || err.statusCode || 500` with `err.message`.
- Auth middleware (`backend/src/middleware/auth.ts`):
  - `requireAuth`: Valid Staff JWT (`!isMember`); `401` if missing/invalid, `403` if Member JWT.
  - `requireMemberAuth`: Valid Member JWT (`isMember === true`); `401` if missing/invalid, `403` if Staff JWT.
  - `requireAnyAuth`: Either valid Staff or Member JWT.

---

## Endpoint Inventory by Module

### 0. System & Static
| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness probe returning `{ status: 'ok' }` |
| `GET` | `/uploads/*` | Public | Static local uploads directory |

### 1. Authentication (`/api/auth`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Public | `loginSchema` (email/username + password) | Staff login -> `{ token, user }` |
| `POST` | `/api/auth/logout` | Public | None | Stateless logout `{ ok: true }` |
| `GET` | `/api/auth/me` | `requireAuth` | None | Current staff profile (DB recheck) |
| `POST` | `/api/auth/change-password` | `requireAnyAuth` | `changePasswordSchema` (min 6) | Change own password |
| `POST` | `/api/auth/member/login` | Public | `loginSchema` | Member login -> `{ token, user }` |
| `GET` | `/api/auth/member/me` | `requireMemberAuth` | None | Current member profile (DB recheck) |
| `POST` | `/api/auth/forgot-password/request` | Public + `FixedWindowRateLimiter(3/hr)` | `forgotPasswordRequestSchema` | Send 4-digit OTP to `personalEmail` |
| `POST` | `/api/auth/forgot-password/verify-otp` | Public | `forgotPasswordVerifySchema` (4 digits) | Verify OTP -> single-use `resetToken` |
| `POST` | `/api/auth/forgot-password/reset` | Public | `forgotPasswordResetSchema` (min 6, match) | Reset password via `resetToken` |

### 2. Organization (`/api/organization`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/organization/public` | Public | None | Org name, address, phone, email |
| `GET` | `/api/organization` | `requireAuth` | None | Full org settings + notification flags |
| `PUT` | `/api/organization` | `requireAuth` *(no role guard!)* | `updateOrganizationSchema` | Update org settings & flags |

### 3. Branches (`/api/branches`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/branches` | `requireAuth` | None | List branches (branch-locked to own) |
| `POST` | `/api/branches` | `requireAuth` *(no role guard!)* | `branchInputSchema` | Create branch |
| `PUT` | `/api/branches/:id` | `requireAuth` *(no role guard!)* | ID + `branchUpdateSchema` | Update branch |
| `PATCH` | `/api/branches/:id/status` | `requireAuth` *(no role guard!)* | ID + `{ is_active }` | Activate/deactivate branch |

### 4. Staff (`/api/staff` & `/api/guest-trainer-specializations`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/staff/specializations` | `requireAuth` | None | Trainer specialization ENUM values |
| `GET` | `/api/guest-trainer-specializations` | `requireAuth` | None | Guest trainer specializations |
| `POST` | `/api/staff` | `requireAuth` (`Owner`/`Manager`) | `createStaffSchema` | Create staff account |
| `GET` | `/api/staff` | `requireAuth` | `?branchId` | List staff in org/branch |
| `PATCH` | `/api/staff/:id` | `requireAuth` (self or `Owner`/`Manager`) | ID + `updateStaffSchema` | Edit staff record |
| `PATCH` | `/api/staff/:id/status` | `requireAuth` (`Owner`/`Manager`) | ID + `statusSchema` | Activate/deactivate staff |
| `DELETE` | `/api/staff/:id` | `requireAuth` (`Owner`/`Manager`) | ID | Hard delete staff |

### 5. Members (`/api/members`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `POST` | `/api/members` | `requireAuth` *(no role guard!)* | `addMemberSchema` | Register member |
| `GET` | `/api/members` | `requireAuth` | `?branchId` | List members + membership summary |
| `GET` | `/api/members/:memberId` | `requireAuth` | `memberIdSchema` | Get member detail |
| `PATCH` | `/api/members/:memberId` | `requireAuth` *(no role guard!)* | `memberIdSchema`, `updateMemberSchema` | Update member |
| `DELETE` | `/api/members/:memberId` | `requireAuth` *(no role guard!)* | `memberIdSchema` | Hard delete member |

### 6. Body Records (`/api/members/:memberId/body-*`, `/api/body-*-/me`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/members/:memberId/body-composition` | `requireAuth` | `memberIdSchema` | Staff view member body composition |
| `POST` | `/api/members/:memberId/body-composition` | `requireAuth` + `upload.array('photos', 10)` | `compositionSchema` | Staff log body composition |
| `GET` | `/api/members/:memberId/body-measurement` | `requireAuth` | `memberIdSchema` | Staff view member measurements |
| `POST` | `/api/members/:memberId/body-measurement` | `requireAuth` | `measurementSchema` | Staff log measurements |
| `GET` | `/api/body-composition/me` | `requireMemberAuth` | None | Member view own composition |
| `POST` | `/api/body-composition/me` | `requireMemberAuth` + `upload.array('photos', 10)` | `compositionSchema` | Member log composition + milestones |
| `GET` | `/api/body-measurement/me` | `requireMemberAuth` | None | Member view own measurements |
| `POST` | `/api/body-measurement/me` | `requireMemberAuth` | `measurementSchema` | Member log measurements |

### 7. Member Profile & Medical (`/api/member-profile`, `/api/medical`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/member-profile/:userId/progress-events` | `requireAnyAuth` (`canAccessRequestedMember`) | `userIdSchema` | Recalculate progress & unlock milestones |
| `POST` | `/api/member-profile/:userId/dismiss-celebration` | `requireAnyAuth` (`canAccessRequestedMember`) | `userIdSchema` | Dismiss 100% goal modal |
| `GET` | `/api/member-profile/:userId` | `requireAnyAuth` (`canAccessRequestedMember`) | `userIdSchema` | Get member profile |
| `PUT` | `/api/member-profile/:userId` | `requireAnyAuth` (`canAccessRequestedMember`) | `updateProfileSchema` | Update profile / target weight |
| `PUT` | `/api/member-profile/:userId/photo` | `requireMemberAuth` (`canAccessRequestedMember`) | `upload.single('photo')` | Upload member photo |
| `DELETE` | `/api/member-profile/:userId/photo` | `requireMemberAuth` (`canAccessRequestedMember`) | `userIdSchema` | Clear member photo |
| `GET` | `/api/medical/me` | `requireMemberAuth` | None | Get own medical info |
| `PUT` | `/api/medical/me` | `requireMemberAuth` | `upsertMedicalInfoSchema` | Save own medical info |

### 8. Packages, Promo Codes & Memberships (`/api/packages`, `/api/promo-codes`, `/api/memberships`)
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/packages` | `requireAuth` | `?branchId`, `?activeOnly` | List packages |
| `GET` | `/api/packages/:id` | `requireAuth` | `idSchema` | Get package |
| `POST` | `/api/packages` | `requireAuth` (`Owner`) | `createPackageSchema` | Create package |
| `PUT` | `/api/packages/:id` | `requireAuth` (`Owner`) | `updatePackageSchema` | Update package |
| `PATCH` | `/api/packages/:id/status` | `requireAuth` (`Owner`) | `{ is_active }` | Toggle package status |
| `DELETE` | `/api/packages/:id` | `requireAuth` (`Owner`) | `idSchema` | Delete unsold package |
| `GET` | `/api/promo-codes` | `requireAuth` | `?branchId`, `?activeOnly` | List promo codes |
| `GET` | `/api/promo-codes/validate/:code` | `requireAuth` | `code`, `?branchId` | Validate promo code |
| `POST` | `/api/promo-codes` | `requireAuth` (`Owner`/`Manager`) | `createPromoCodeSchema` | Create promo code (<=15%) |
| `PATCH` | `/api/promo-codes/:id/deactivate` | `requireAuth` (`Owner`/`Manager`) | ID *(branch check after write!)* | Deactivate promo code |
| `POST` | `/api/memberships/me/freeze-request` | `requireMemberAuth` | `freezeBodySchema` (15/30d) | Member request freeze |
| `GET` | `/api/memberships/me/freeze-request` | `requireMemberAuth` | None | Member pending freeze request |
| `POST` | `/api/memberships/me/renewal-request` | `requireMemberAuth` | None | Member request renewal |
| `GET` | `/api/memberships/me/renewal-request` | `requireMemberAuth` | None | Member pending renewal request |
| `GET` | `/api/memberships/me/current` | `requireMemberAuth` | None | Member current membership |
| `GET` | `/api/memberships/me/payments` | `requireMemberAuth` | None | Member payment ledger |
| `GET` | `/api/memberships/freeze-requests/pending` | `requireAuth` *(no role guard!)* | `?branchId` | List pending freeze requests |
| `POST` | `/api/memberships/freeze-requests/:requestId/review` | `requireAuth` *(no role guard!)* | `reviewFreezeRequestSchema` | Approve/decline freeze |
| `GET` | `/api/memberships/renewal-requests/pending` | `requireAuth` *(no role guard!)* | `?branchId` | List pending renewals |
| `POST` | `/api/memberships/renewal-requests/:requestId/review` | `requireAuth` *(no role guard!)* | `reviewRenewalRequestSchema` | Approve/decline renewal |
| `GET` | `/api/memberships/payments` | `requireAuth` *(no role guard!)* | `?branchId` | List all payments |
| `GET` | `/api/memberships/reports/revenue` | `requireAuth` (`Owner`/`Manager`) | `?period`, `?branchId` | Revenue & member report |
| `GET` | `/api/memberships/reports/analytics-summary` | `requireAuth` (`Owner`/`Manager`) | `?branchId` | Monthly analytics summary |
| `PATCH` | `/api/memberships/:membershipId/payment` | `requireAuth` *(no role guard!)* | `correctPaymentSchema` | Correct payment amount/method |
| `GET` | `/api/memberships/:memberId/current` | `requireAuth` | `memberIdSchema` | Member current membership (staff) |
| `POST` | `/api/memberships/:memberId` | `requireAuth` *(no role guard!)* | `assignBodySchema` | Assign initial membership |
| `POST` | `/api/memberships/:memberId/renew` | `requireAuth` *(no role guard!)* | `renewBodySchema` | Renew membership |
| `POST` | `/api/memberships/:memberId/upgrade` | `requireAuth` *(no role guard!)* | `assignBodySchema` | Upgrade membership |
| `POST` | `/api/memberships/:memberId/downgrade` | `requireAuth` *(no role guard!)* | `assignBodySchema` | Downgrade membership |
| `POST` | `/api/memberships/:memberId/freeze` | `requireAuth` *(no role guard!)* | `freezeBodySchema` | Freeze membership |
| `POST` | `/api/memberships/:memberId/cancel` | `requireAuth` *(no role guard!)* | `cancelBodySchema` | Cancel membership |

### 9. Attendance, Staff Attendance, Shifts, Schedules, Bookings, Leave
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `POST` | `/api/access/scan` | `requireAuth` *(branch lock)* | `scanSchema` | Member QR scan check-in/out |
| `GET` | `/api/access/me/qr` | `requireMemberAuth` | None | Member QR token + live access check |
| `GET` | `/api/attendance/today` | `requireAuth` | `?branchId` | Today's check-ins + hourly chart |
| `GET` | `/api/attendance/records` | `requireAuth` | `?branchId` | Today's member visit log |
| `GET` | `/api/attendance/me` | `requireMemberAuth` | None | Member own attendance history |
| `GET` | `/api/attendance/member/:memberId` | `requireAuth` | `memberIdSchema` | Member visit log (staff) |
| `POST` | `/api/staff-access/scan` | `requireAuth` *(branch lock)* | `scanSchema` | Staff QR scan check-in/out |
| `GET` | `/api/staff-access/records` | `requireAuth` | `?branchId` | Today's staff visit log |
| `GET` | `/api/staff-access/me/qr` | `requireAuth` | None | Own staff QR token |
| `GET` | `/api/shift-schedule/me` | `requireAuth` (`Trainer`) | None | Trainer own weekly shifts |
| `GET` | `/api/shift-schedule` | `requireAuth` (`Owner`/`Manager`/`Receptionist`) | `kindSchema`, `branchId` | Branch weekly shift board |
| `PUT` | `/api/shift-schedule` | `requireAuth` (`Owner`/`Manager`) | `putScheduleSchema` + `validateWeek` | Replace branch shift template |
| `POST` | `/api/schedules` | `requireAuth` (`Owner`/`Manager`) | `createScheduleSchema` + `upload.array` | Create group class |
| `GET` | `/api/schedules` | `requireAuth` | `?branchId` | List group classes |
| `GET` | `/api/schedules/trainers` | `requireAuth` | `?branchId` | Active trainers dropdown |
| `PUT` | `/api/schedules/:id` | `requireAuth` (`Owner`/`Manager`) | `updateScheduleSchema` + `upload.array` | Update/cancel class |
| `GET` | `/api/class-bookings/sessions` | `requireMemberAuth` | None | Member class + personal sessions |
| `POST` | `/api/class-bookings/sessions/:id/book` | `requireMemberAuth` | `parseSessionId` | Book seat or join waitlist (max 15) |
| `DELETE` | `/api/class-bookings/sessions/:id/cancel` | `requireMemberAuth` | `parseSessionId` | Cancel booking + promote waitlist |
| `GET` | `/api/class-bookings/sessions/:id/attendance` | `requireAuth` *(org bypass if null!)* | `parseSessionId` | Class roster |
| `POST` | `/api/class-bookings/sessions/:id/attendance/:bookingId/present` | `requireAuth` *(org bypass if null!)* | `parseSessionId` | Mark attendee present |
| `POST` | `/api/leave-requests` | `requireAuth` | `createSchema` | Submit leave request |
| `GET` | `/api/leave-requests/mine` | `requireAuth` | None | Own leave requests |
| `GET` | `/api/leave-requests` | `requireAuth` (`Owner`/`Manager`) | `?branchId` | Staff leave requests |
| `PATCH` | `/api/leave-requests/:id` | `requireAuth` (`Owner`/`Manager`) | `reviewSchema` | Approve/reject leave |
| `DELETE` | `/api/leave-requests/:id` | `requireAuth` (`Owner`/`Manager`) | `idSchema` | Delete leave request |

### 10. Exercises, Workouts, Trainers, Reviews, Messages, Notifications
| Method | Path | Auth / Role | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/exercises` | `requireAnyAuth` | None | Exercise library + muscle groups |
| `GET` | `/api/exercises/muscle-groups` | `requireAnyAuth` | None | 16 muscle groups |
| `POST` | `/api/exercises` | `requireAnyAuth` | `createExerciseSchema` | Add custom exercise |
| `GET` | `/api/workout-plans` | `requireAuth` (`Trainer`) | None | List trainer plans |
| `POST` | `/api/workout-plans` | `requireAuth` (`Trainer`) | `createPlanSchema` | Create workout plan |
| `PUT` | `/api/workout-plans/:id` | `requireAuth` (`Trainer`) | `updatePlanSchema` | Update workout plan |
| `DELETE` | `/api/workout-plans/:id` | `requireAuth` (`Trainer`) | ID | Delete workout plan |
| `POST` | `/api/workout-plans/:id/assign` | `requireAuth` (`Trainer`) | `assignSchema` (<=200) | Assign plan to client(s) |
| `GET` | `/api/workout-plans/clients/:clientId/workout-plan` | `requireAuth` (`Trainer`) | ID, `?weekOffset` | Client plan & completions |
| `POST` | `/api/workout-plans/clients/:clientId/exercise-completions` | `requireAuth` (`Trainer`) | `exerciseToggleSchema` | Toggle client exercise |
| `GET` | `/api/my-workout-plan` | `requireMemberAuth` | `?weekOffset` | Member plan & streak |
| `POST` | `/api/my-workout-plan` | `requireMemberAuth` | `createPlanSchema` | Member self-plan (if unassigned) |
| `POST` | `/api/my-workout-plan/completions` | `requireMemberAuth` | `completionSchema` | Mark workout day complete |
| `DELETE` | `/api/my-workout-plan/completions` | `requireMemberAuth` | `completionSchema` | Unmark workout day |
| `POST` | `/api/my-workout-plan/exercise-completions` | `requireMemberAuth` | `exerciseToggleSchema` | Toggle exercise completion |
| `GET` | `/api/trainer-profile/me` | `requireAuth` (`Trainer`) | None | Own trainer profile |
| `PUT` | `/api/trainer-profile/me` | `requireAuth` (`Trainer`) | `updateSchema` | Update trainer profile |
| `PUT` | `/api/trainer-profile/me/photo` | `requireAuth` (`Trainer`) | `upload.single('photo')` | Upload trainer photo |
| `GET` | `/api/trainer-profile/my-clients` | `requireAuth` (`Trainer`) | None | Assigned clients + medical info |
| `GET` | `/api/trainer-profile/branch-trainers` | `requireMemberAuth` | None | Browse branch trainers |
| `GET` | `/api/trainer-profile/branch-trainers/:trainerId` | `requireMemberAuth` | ID | View trainer detail |
| `GET` | `/api/trainer-dashboard/schedule` | `requireAuth` (`Trainer`) | None | List trainer sessions |
| `POST` | `/api/trainer-dashboard/schedule` | `requireAuth` (`Trainer`) | `createSessionSchema` | Create trainer session |
| `PATCH` | `/api/trainer-dashboard/schedule/:id` | `requireAuth` (`Trainer`) | `createSessionSchema` | Update trainer session |
| `DELETE` | `/api/trainer-dashboard/schedule/:id` | `requireAuth` (`Trainer`) | ID | Delete trainer session |
| `GET` | `/api/trainer-dashboard/attendance` | `requireAuth` (`Trainer`) | None | List session attendance |
| `POST` | `/api/trainer-dashboard/attendance` | `requireAuth` (`Trainer`) | `markAttendanceSchema` | Mark session attendance |
| `PATCH` | `/api/trainer-dashboard/attendance/:id` | `requireAuth` (`Trainer`) | `updateAttendanceSchema` | Update session attendance |
| `DELETE` | `/api/trainer-dashboard/attendance/:id` | `requireAuth` (`Trainer`) | ID | Delete session attendance |
| `POST` | `/api/trainer-requests` | `requireMemberAuth` | `createSchema` | Request branch trainer |
| `POST` | `/api/trainer-requests/unassign` | `requireMemberAuth` | None | Unassign own trainer |
| `GET` | `/api/trainer-requests/mine` | `requireMemberAuth` | None | Own trainer requests |
| `GET` | `/api/trainer-requests/trainers` | `requireAuth` | `?branchId` | Browse trainers (staff) |
| `GET` | `/api/trainer-requests/trainers/:trainerId` | `requireAuth` | `idSchema` | View trainer detail (staff) |
| `GET` | `/api/trainer-requests/trainers/:trainerId/clients` | `requireAuth` *(no role guard!)* | `idSchema` | View trainer clients + medical info |
| `GET` | `/api/trainer-requests` | `requireAuth` | `?branchId` | List trainer requests |
| `PATCH` | `/api/trainer-requests/:id` | `requireAuth` *(no role guard!)* | `reviewSchema` | Approve/decline trainer request |
| `GET` | `/api/trainer-performance/me` | `requireAuth` | None | Own trainer KPIs (revenue zeroed) |
| `GET` | `/api/trainer-performance/staff/:trainerId` | `requireAuth` (`Owner`/`Manager`) | ID | Trainer KPIs + revenue |
| `GET` | `/api/trainer-reviews/:trainerId/public` | `requireAuth` | `trainerIdSchema` | Public reviews + avg rating |
| `GET` | `/api/trainer-reviews/:trainerId/my-review` | `requireMemberAuth` | `trainerIdSchema` | Member own review |
| `PUT` | `/api/trainer-reviews/:trainerId` | `requireMemberAuth` | `upsertSchema` (1–5) | Upsert review for assigned trainer |
| `GET` | `/api/messages/conversations` | `requireAnyAuth` *(missing Trainer check!)* | None | List conversations |
| `POST` | `/api/messages/conversations` | `requireAnyAuth` *(missing Trainer check!)* | `createConversationSchema` | Get/create conversation |
| `GET` | `/api/messages/conversations/:id/messages` | `requireAnyAuth` *(missing Trainer check!)* | `listMessagesQuerySchema` | List thread messages |
| `POST` | `/api/messages/conversations/:id/messages` | `requireAnyAuth` *(missing Trainer check!)* | `sendSchema` (<=2000) | Send message |
| `PATCH` | `/api/messages/conversations/:id/read` | `requireAnyAuth` *(missing Trainer check!)* | `idSchema` | Mark peer messages read |
| `GET` | `/api/messages/unread-count` | `requireAnyAuth` *(missing Trainer check!)* | None | Total unread count |
| `GET` | `/api/notifications` | `requireAuth` | None | Live org-wide staff notifications |
| `POST` | `/api/notifications/push-token` | `requireAnyAuth` | Manual string check | Register Expo push token |
| `DELETE` | `/api/notifications/push-token` | `requireAnyAuth` *(no ownership check!)* | Manual string check | Delete push token |
| `GET` | `/api/notifications/trainer` | `requireAuth` (`Trainer`) | None | Live trainer notifications |
| `GET` | `/api/notifications/trainer/preferences` | `requireAuth` (`Trainer`) | None | Get trainer notification prefs |
| `PUT` | `/api/notifications/trainer/preferences` | `requireAuth` (`Trainer`) | **None** | Update trainer notification prefs |
| `GET` | `/api/notifications/member` | `requireMemberAuth` | None | Live member notifications |
| `GET` | `/api/notifications/preferences` | `requireMemberAuth` | None | Get member notification prefs |
| `PUT` | `/api/notifications/preferences` | `requireMemberAuth` | Manual boolean check | Update member notification prefs |
