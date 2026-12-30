# MyGym – User Roles and Permissions Analysis

**Document ID:** QA-PA-005  
**Source of Truth (Frontend):** `frontend/src/lib/permissions.ts`  
**Source of Truth (Email Domains):** `backend/src/utils/roleEmail.ts`  
**Auth Guards:** `backend/src/middleware/auth.ts`, `backend/src/middleware/branchScope.ts`  

---

## 1. Roles & Email Domain Enforcement

Every account carries a role-specific email domain enforced during staff/member creation and verified on login (`staffEmailMatchesRole` / `emailMatchesDomain`):

| Actor / Role | `roleLabel` | `isMember` | Required Email Domain | Branch Scope | Portal Entry |
|---|---|---|---|---|---|
| **Owner** | `Owner` | `false` | `@owner.app` | `branchId: null` (Org-wide; optional `?branchId`) | Web `/dashboard` |
| **Manager** | `Manager` | `false` | `@manager.app` | Locked to `staff.branch_id` | Web `/dashboard` |
| **Receptionist** | `Receptionist` | `false` | `@reception.app` | Locked to `staff.branch_id` | Web `/dashboard` |
| **Trainer** | `Trainer` | `false` | `@trainer.app` | Locked to `staff.branch_id` | Web `/trainer` & Mobile Trainer |
| **Guest Trainer** | `Guest Trainer` | `false` | `@guesttrainer.app` | Record-only; **login blocked** | None (cannot log in) |
| **Member** | `Member` | `true` | `@member.app` | Assigned `members.branch_id` | Web `/member-home` & Mobile Member |

---

## 2. Frontend Route Access Matrix (`frontend/src/lib/permissions.ts`)

| Route / Feature | Owner | Manager | Receptionist | Trainer | Guest Trainer | Member |
|---|---|---|---|---|---|---|
| `/dashboard` | Allow | Allow | Allow | Allow | Deny | Deny (`MemberRoute` only) |
| `/members`, `/members/:memberId` | Allow | Allow | Allow | Allow | Deny | Deny |
| `/memberships` | Allow | Deny | Allow | Deny | Deny | Deny |
| `/attendance` | Allow | Allow | Deny | Allow | Deny | Deny |
| `/classes` | Allow | Allow | Allow | Allow | Deny | Deny |
| `/staff` | Allow | Allow | Deny | Deny | Deny | Deny |
| `/billing` | Allow | Allow | Allow | Deny | Deny | Deny |
| `/analytics` | Allow | Deny | Deny | Deny | Deny | Deny |
| `/branches` | Allow | Deny | Deny | Deny | Deny | Deny |
| `/users` | Allow | Allow | Deny | Deny | Deny | Deny |
| `/settings` | Allow | Deny | Deny | Deny | Deny | Deny |
| `/profile` | Allow | Allow | Allow | Allow | Deny | Deny |
| `/browse-trainers` | Allow | Allow | Allow | Deny | Deny | Deny |
| `/browse-trainers/performance` | Allow | Allow | Deny | Deny | Deny | Deny |
| `/trainer/*` (`TrainerRoute`) | Deny | Deny | Deny | Allow | Deny | Deny |
| `/member-*`, `/member/classes` (`MemberRoute`) | Deny | Deny | Deny | Deny | Deny | Allow |

---

## 3. Backend Authorization Enforcement vs. Expected Policy Gaps

Inspection of the 26 backend modules identified critical discrepancies where **frontend routes hide UI pages, but backend endpoints omit role/tenant checks**:

1. **`permissions` & `staff_permissions` tables are unused:** Migration `007_seed_permissions.sql` seeds 11 permission codes (`organization.manage`, `branch.manage`, etc.), yet no backend middleware reads `staff_permissions`. Access control relies purely on ad-hoc `authUser.roleLabel` checks.
2. **Missing Backend Role Checks (Broken Access Control Risk):**
   - `PUT /api/organization`: Only uses `requireAuth` — Trainers/Receptionists can edit org settings.
   - `POST / PUT / PATCH /api/branches/*`: Only uses `requireAuth` — any staff role can create/edit/deactivate branches.
   - `POST / PATCH / DELETE /api/members/*`: Only uses `requireAuth` — Trainers can delete members or reset member passwords.
   - `POST /api/memberships/*` (assign/renew/upgrade/downgrade/freeze/cancel), `GET /api/memberships/payments`, `PATCH /api/memberships/:id/payment`, `POST /api/memberships/*-requests/:id/review`: Only use `requireAuth` — Trainers can manipulate billing and cancel memberships.
   - `PATCH /api/trainer-requests/:id` & `GET /api/trainer-requests/trainers/:trainerId/clients`: Only use `requireAuth` — Receptionists/Trainers can approve requests or read medical conditions/allergies of any trainer's clients.
   - `/api/messages/*`: Uses `requireAnyAuth` without rejecting non-Trainer staff (`Owner`, `Manager`, `Receptionist`), contradicting `messages.controller.ts` comments.
   - `POST /api/exercises`: Uses `requireAnyAuth`, allowing Members to pollute the global exercise library.
3. **Write-Before-Authorize & Tenant/Branch Isolation Gaps:**
   - `PATCH /api/promo-codes/:id/deactivate`: Executes DB update *before* checking Manager's `branchId`.
   - `body-records.service.ts` (`assertMemberInScope`): Fallback query ignores `branchId`, allowing cross-branch reads/writes.
   - `class-bookings.service.ts` (`getScheduleForStaff`): Omits `organization_id` filter when `staffBranchId === null` (Owner cross-org leak).
   - `member-profile.controller.ts` (`getProgressEvents`, `dismissCelebrationController`): Missing org/branch verification for staff.
   - `DELETE /api/notifications/push-token`: Deletes any matching token without checking token owner.
