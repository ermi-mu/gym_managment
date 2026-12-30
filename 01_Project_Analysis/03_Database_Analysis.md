# MyGym – Database Analysis Report

**Document ID:** QA-PA-003  
**Database Engine:** MySQL `8.0.46-0ubuntu0.24.04.6` (`InnoDB`, `+03:00` session timezone)  
**Repo Migrations:** `backend/src/db/migrations/001` through `031` (31 SQL files)  
**Live Database Inspected (Read-Only):** `scitech_valley` (52 tables total)  

---

## 1. Schema & Migration Overview

- **Migration Runner (`backend/src/db/migrate.ts`):** Executes files in `backend/src/db/migrations/` sorted lexicographically, tracking applied filenames in `_migrations (name, applied_at)`. It does **not** filter strictly by `.sql`, does **not** wrap files in transactions, and does **not** track file checksums.
- **Seed Runner (`backend/src/db/seed.ts`):** Refuses to run when `NODE_ENV === 'production'`. Expects `backend/src/db/seeds/`, which does not exist in the repository; instead, reference data (`guest_trainer_specializations`, `permissions`, `muscle_groups`, `exercises`, `exercise_muscle_groups`) is embedded directly inside migrations `002`, `007`, and `018`.

---

## 2. Complete Table Inventory (From Repository Migrations)

| # | Migration | Table | Primary Key | Key Constraints / ENUMs / CHECKs | Key Foreign Keys (`ON DELETE`) |
|---|---|---|---|---|---|
| 1 | `001` | `organizations` | `id` | Default currency `'ETB'`, notification flags | — |
| 2 | `001` | `branches` | `id` | `idx_branches_org` | `organization_id -> organizations` (`CASCADE`) |
| 3 | `002`, `023` | `staff` | `id` | `UNIQUE(email)`, `UNIQUE(qr_access_token)`, OTP/reset SHA-256 `CHAR(64)` hashes | `organization_id` (`CASCADE`), `branch_id` (`SET NULL`), `created_by` (`SET NULL`) |
| 4 | `002` | `staff_branches` | `(staff_id, branch_id)` | Composite PK | `staff_id`, `branch_id` (`CASCADE`) |
| 5 | `002` | `guest_trainer_specializations` | `id` | `UNIQUE(name)`; 14 seeded rows | — |
| 6 | `002` | `guest_trainer_details` | `staff_id` | PK=FK | `staff_id` (`CASCADE`), `specialization_id` (`SET NULL`) |
| 7 | `002`, `007` | `permissions` | `id` | `UNIQUE(code)`; 11 seeded rows | — |
| 8 | `002` | `staff_permissions` | `(staff_id, permission_id)` | Composite PK | `staff_id`, `permission_id` (`CASCADE`) |
| 9 | `003` | `trainer_profiles` | `id` | `UNIQUE(staff_id)`, `availability_status` DEF `'Available'` | `staff_id` (`CASCADE`) |
| 10 | `003` | `trainer_certifications` | `id` | `name`, `issuer`, `issued_year` | `trainer_profile_id` (`CASCADE`) |
| 11 | `003` | `trainer_specializations` | `id` | 15-value `ENUM` | `trainer_profile_id` (`CASCADE`) |
| 12 | `004`, `011` | `members` | `id` | `UNIQUE(email)`, `UNIQUE(qr_access_token)`, `ENUM('active','inactive')`, `FULLTEXT(first_name,last_name)` | `branch_id` (`CASCADE`), `assigned_trainer_id` (`SET NULL`), `registered_by` (**RESTRICT**) |
| 13 | `004` | `medical_info` | `id` | `UNIQUE(member_id)` | `member_id` (`CASCADE`), `updated_by` (`SET NULL`) |
| 14 | `004` | `medical_conditions` | `id` | `condition_name` | `medical_info_id` (`CASCADE`) |
| 15 | `004` | `medical_allergies` | `id` | `allergy_name` | `medical_info_id` (`CASCADE`) |
| 16 | `005` | `membership_packages` | `id` | `ENUM('none','basic','unlimited')`, `peak_hours JSON` | `branch_id` (`CASCADE`) |
| 17 | `005`, `017` | `memberships` | `id` | `UNIQUE(invoice_number)`, embedded payment fields | `member_id` (`CASCADE`), `package_id` (**RESTRICT**), `promo_code_id` (`SET NULL`), `payment_*_by` (`SET NULL`) |
| 18 | `005` | `membership_freezes` | `id` | `start_date`, `end_date` | `membership_id` (`CASCADE`), `approved_by` (`SET NULL`) |
| 19 | `005` | `membership_freeze_requests` | `id` | `duration_days`, `status` DEF `'pending'` | `membership_id`, `member_id` (`CASCADE`) |
| 20 | `006` | `assessments` | `id` | Legacy body assessments | `member_id` (`CASCADE`), `trainer_id` (**RESTRICT**) |
| 21 | `008`, `028` | `member_profiles` | `member_id` | Target/start weight, `progress_percent`, `milestones_shown JSON` | `member_id` (`CASCADE`) |
| 22 | `009` | `schedules` | `id` | `image_urls JSON` *(syntax defect in 009!)* | `branch_id` (`CASCADE`) |
| 23 | `010` | `trainer_requests` | `id` | `ENUM('pending','approved','declined')` | `member_id`, `trainer_id`, `branch_id` (`CASCADE`), `reviewed_by` (`SET NULL`) |
| 24 | `011` | `member_trainer_assignments` | `id` | `start_date`, `end_date` | `member_id` (`CASCADE`), `trainer_id` (**RESTRICT**), `assigned_by` (`SET NULL`) |
| 25 | `012` | `trainer_sessions` | `id` | `ENUM('Personal','Class','Assessment')` | `trainer_id`, `member_id` (`CASCADE`) |
| 26 | `013` | `session_attendance` | `id` | `UNIQUE(session_id)`, `ENUM('Present','Absent')` | `trainer_id`, `session_id` (`CASCADE`) |
| 27 | `014` | `body_composition_records` | `id` | `photo_urls JSON`, `DECIMAL(4,1)` BMI/fat | `member_id` (`CASCADE`), `recorded_by` (`SET NULL`) |
| 28 | `014` | `body_measurement_records` | `id` | Waist/hip/chest/arm/forearm cm | `member_id` (`CASCADE`), `recorded_by` (`SET NULL`) |
| 29 | `015` | `branch_shifts` | `id` | `UNIQUE(branch_id,day_of_week,period)` | `branch_id` (`CASCADE`) |
| 30 | `015` | `branch_shift_trainers` | `id` | `UNIQUE(branch_id,day_of_week,trainer_id)` | `shift_id`, `trainer_id` (`CASCADE`) |
| 31 | `015` | `branch_reception_shifts` | `id` | `UNIQUE(branch_id,day_of_week,period)` | `branch_id` (`CASCADE`) |
| 32 | `015` | `branch_reception_shift_staff` | `id` | `UNIQUE(branch_id,day_of_week,receptionist_id)` | `shift_id`, `receptionist_id` (`CASCADE`) |
| 33 | `016` | `attendance` | `id` | `ENUM('scan','auto_closed')` | `member_id`, `branch_id` (`CASCADE`) |
| 34 | `017` | `promo_codes` | `id` | `UNIQUE(branch_id,code)`, `CHECK (discount_percent > 0 AND discount_percent <= 15.00)` | `branch_id` (`CASCADE`) |
| 35 | `018` | `muscle_groups` | `id` | `UNIQUE(name)`, `ENUM('upper_body','lower_body','full_body')` (16 rows) | — |
| 36 | `018` | `exercises` | `id` | `UNIQUE(name)` (171 seeded rows) | — |
| 37 | `018` | `exercise_muscle_groups` | `(exercise_id, muscle_group_id)` | `is_primary` (328 seeded rows) | `exercise_id`, `muscle_group_id` (`CASCADE`) |
| 38 | `019` | `membership_renewal_requests` | `id` | `status` DEF `'pending'` | `membership_id`, `member_id` (`CASCADE`) |
| 39 | `020` | `workout_plans` | `id` | `trainer_id` or `member_id` | `trainer_id`, `member_id` (`CASCADE`) |
| 40 | `020` | `workout_plan_exercises` | `id` | `day_of_week ENUM`, `position` | `plan_id`, `exercise_id` (`CASCADE`) |
| 41 | `021` | `workout_plan_assignments` | `id` | `UNIQUE(member_id)` | `member_id`, `plan_id`, `trainer_id` (`CASCADE`) |
| 42 | `021` | `workout_day_completions` | `id` | `UNIQUE(member_id,plan_id,day_of_week,week_start)` | `member_id`, `plan_id` (`CASCADE`) |
| 43 | `022` | `class_bookings` | `id` | `UNIQUE(member_id,schedule_id)`, `ENUM('booked','waitlisted','cancelled','attended')` | `schedule_id`, `member_id` (`CASCADE`) |
| 44 | `023` | `staff_attendance` | `id` | `check_in_at`, `check_out_at` | `staff_id`, `branch_id` (`CASCADE`) |
| 45 | `024` | `leave_requests` | `id` | `leave_type ENUM`, `status ENUM('pending','approved','rejected')` | `staff_id` (`CASCADE`), `reviewed_by` (`SET NULL`) |
| 46 | `025` | `trainer_reviews` | `id` | `UNIQUE(trainer_id,member_id)`, `CHECK (rating BETWEEN 1 AND 5)` | `trainer_id`, `member_id` (`CASCADE`) |
| 47 | `026` | `conversations` | `id` | `UNIQUE(member_id,trainer_id)` | `member_id`, `trainer_id` (`CASCADE`) |
| 48 | `026` | `messages` | `id` | `ENUM('member','trainer')` | `conversation_id` (`CASCADE`); polymorphic `sender_id` |
| 49 | `027` | `member_notification_preferences` | `member_id` | 5 boolean toggles | `member_id` (`CASCADE`) |
| 50 | `027` | `trainer_notification_preferences` | `trainer_id` | 5 boolean toggles | `trainer_id` (`CASCADE`) |
| 51 | `029` | `workout_exercise_completions` | `id` | `UNIQUE(member_id,plan_id,exercise_id,week_start)` | `member_id`, `plan_id` (`CASCADE`); **no FK on `exercise_id`** |
| 52 | `030` | `workout_plan_assignment_history` | `id` | `assigned_at`, `replaced_at` | `member_id`, `plan_id` (`CASCADE`); **no FK on `trainer_id`** |
| 53 | `031` | `push_tokens` | `id` | `UNIQUE(push_token)`, `ENUM('member','staff')` | None (polymorphic `user_id`) |

*(Plus `_migrations` and `_seeds` runner metadata tables.)*

---

## 3. Live Schema Drift (`scitech_valley` vs Repository Migrations)

Direct read-only inspection of `scitech_valley` revealed major drift between the repository's `migrations/` folder and the live database:

1. **Missing Tables in Live DB:** 3 tables present in repo migrations (`guest_trainer_specializations`, `guest_trainer_details`, `membership_freeze_requests`) **do not exist** in `scitech_valley` (meaning freeze-request endpoints in `memberships` and guest-trainer endpoints in `staff` will fail with `ER_NO_SUCH_TABLE` against `scitech_valley`!).
2. **Legacy Migration Filenames:** `scitech_valley._migrations` has 53 rows, including **22 legacy/renumbered filenames** absent from `backend/src/db/migrations/` (e.g., `010_trainer_profile_expansion.sql`, `026_refresh_exercise_library.sql`, `028_create_seen_notifications.sql`), while the repo's `001`–`031` were renumbered later.
3. **Extra Live Column:** `schedules` in `scitech_valley` contains an `enrolled` column not defined in `009_schedules.sql`.

---

## 4. Database Integrity Risks

1. **Fresh Migration Syntax Failure (`009_schedules.sql:16`):** `image_urls JSON` is placed *after* `FOREIGN KEY` and `INDEX` clauses in `CREATE TABLE schedules`, which fails MySQL syntax validation on a clean database install.
2. **Destructive Re-seed in `018_exercise_library.sql:61-62`:** Unconditionally runs `DELETE FROM exercise_muscle_groups; DELETE FROM exercises;`, which cascades into `workout_plan_exercises` if ever re-executed.
3. **Unsafe `ON DELETE CASCADE` Rules:** Deleting a trainer (`staff`) cascades to `workout_plans` (`020:17`) and `workout_plan_assignments` (`021:25`, even though `trainer_id` is nullable!). Deleting a member cascades to payment/invoice history (`memberships`, `005:34`).
4. **Missing Foreign Keys & Constraints:**
   - `workout_exercise_completions.exercise_id` (`029:13`) has no FK to `workout_plan_exercises(id)`.
   - `schedules.trainer` (`009:5`) is plain `VARCHAR(255)` rather than a FK to `staff(id)`.
   - No DB constraint prevents multiple open `attendance` / `staff_attendance` rows (`check_out_at IS NULL`) or multiple open `member_trainer_assignments` (`end_date IS NULL`).
   - Only 2 `CHECK` constraints exist across all 53 tables (`promo_codes.discount_percent`, `trainer_reviews.rating`).
   - `permissions` / `staff_permissions` tables are seeded (`007`) and queried nowhere in backend RBAC!
