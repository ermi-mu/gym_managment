# MyGym

MyGym is a full-stack gym management platform built with **React + TypeScript** on the frontend, **Node.js + TypeScript** on the backend, and **MySQL** for persistence.

This README is the authoritative team guide for local setup, branching strategy, database workflow, environment variables, and contribution rules.

---

## Tech Stack

| Layer    | Technology                                                                           |
| -------- | ------------------------------------------------------------------------------------ |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, React Router, Axios, Recharts, react-qr-code, jsPDF |
| Backend  | Node.js, TypeScript, Express, mysql2, Zod, JWT, bcrypt                               |
| Database | MySQL 8.x                                                                            |
| UI Icons | Lucide React                                                                         |

---

## Prerequisites

Install these tools before starting:

| Tool    | Version / Notes              |
| ------- | ---------------------------- |
| Node.js | 18.x or 20.x LTS             |
| npm     | Comes with Node.js           |
| MySQL   | 8.x local or remote instance |
| Git     | Latest stable                |

---

## Project Layout

```
mygym/
├── README.md
├── backend/
│   ├── .env.example          ← copy this to .env for local dev
│   ├── src/
│   │   ├── app.ts            ← Express app setup (middleware, routes)
│   │   ├── server.ts         ← HTTP server entrypoint
│   │   ├── config/           ← env validation, DB pool
│   │   ├── db/
│   │   │   ├── migrate.ts    ← migration runner
│   │   │   ├── seed.ts       ← dev-only seed runner (blocked in production)
│   │   │   ├── migrations/   ← numbered SQL migrations (schema + system data)
│   │   │   └── seeds/        ← dev/test data only (never runs in production)
│   │   ├── middleware/        ← auth guards, error handlers
│   │   ├── modules/
│   │   │   ├── auth/         ← staff + member authentication
│   │   │   ├── branches/     ← branch management
│   │   │   └── members/      ← member CRUD, medical info
│   │   └── types/            ← shared TypeScript types & Express extensions
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── main.tsx
    │   ├── api/              ← Axios clients and request helpers
    │   ├── components/
    │   │   ├── layouts/      ← shared shells, nav bars, page frames
    │   │   └── ui/           ← shadcn/ui generated primitives
    │   ├── context/          ← React context providers (e.g. AuthContext)
    │   ├── hooks/            ← custom reusable hooks
    │   ├── pages/            ← one file per page/screen
    │   ├── routes/           ← route guards (ProtectedRoute, PublicOnlyRoute)
    │   └── data/             ← static or mock data
    └── vite.config.ts
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd mygym
```

### 2. Install dependencies

Run `npm install` in both the backend and frontend directories:

```bash
cd backend && npm install
cd ../frontend && npm install
```

> **Note (QR access feature):** the member gym-entry QR code depends on
> [`react-qr-code`](https://www.npmjs.com/package/react-qr-code) (frontend
> dependency, declared in `frontend/package.json`). It is installed by the
> `npm install` above — if you pulled this feature into an existing checkout,
> re-run `npm install` in `frontend/` or the member QR card will fail to build.
> The backend side needs no extra package (tokens use Node's built-in `crypto`),
> and enforcement of package peak-hour windows runs off the existing
> `membership_packages.peak_hours` column.
>
> **Database:** an existing database (created before the QR feature) needs the
> two token columns on `members`. Fresh setups get them from the migrations /
> the idempotent patch script below (STEP 2); to patch an existing DB manually,
> run:
>
> ```sql
> ALTER TABLE members
> ADD COLUMN qr_access_token CHAR(64) UNIQUE,
> ADD COLUMN qr_access_token_issued_at DATETIME;
> ```

> **Note (owner dashboard PDF export):** the Dashboard's **Export** button
> (owner report, branch-aware — one branch or all branches) depends on
> [`jspdf`](https://www.npmjs.com/package/jspdf) and
> [`jspdf-autotable`](https://www.npmjs.com/package/jspdf-autotable) (frontend
> dependencies, declared in `frontend/package.json`; the report builder lives in
> `frontend/src/lib/ownerReport.ts`). They are installed by the `npm install`
> above — if you pulled this feature into an existing checkout, re-run
> `npm install` in `frontend/` or the build will fail with
> `Cannot find module 'jspdf'`. No backend or database changes are needed —
> the export reads existing endpoints only.

### 3. Configure environment variables

#### Backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and set the values for your machine:

```env
PORT=4000
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=scitech_valley
JWT_SECRET=generate_a_long_random_string_here
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173

# Cloudinary (required for member photo uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

> **Never commit `.env` files.** They are listed in `.gitignore`.

#### Frontend

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:4000
```

---

## Database Setup

### How migrations work

The migration runner (`src/db/migrate.ts`) tracks every applied file in a `_migrations` table. Each file runs **exactly once**. Files are numbered and applied in ascending order.

```bash
cd backend
npm run migrate
```

**Example output:**

```
Skipping 001_organizations_and_branches.sql (already applied)
Applied 007_seed_permissions.sql
Migrations up to date.
```

### Migration file list

| File                                          | Purpose                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| `001_organizations_and_branches.sql`          | `organizations`, `branches` tables                                                    |
| `002_staff_and_permissions.sql`               | `staff` (incl. `must_reset_password`, `branch_id`), `permissions`, role assignments   |
| `003_trainer_profiles.sql`                    | `trainer_profiles`, certifications, specializations                                   |
| `004_members_and_medical.sql`                 | `members` (incl. `password_hash`, `last_login_at`, `membership_plan`), medical tables |
| `005_membership_packages_and_memberships.sql` | `membership_packages`, `memberships`, `membership_freezes`                            |
| `006_assessments.sql`                         | `assessments` table                                                                   |
| `007_seed_permissions.sql`                    | Required system permission rows (idempotent, production-safe)                         |
| `008_member_profiles.sql`                     | `member_profiles` table                                                               |
| `009_schedules.sql`                           | `schedules` table                                                                     |

### Adding a new migration

1. Create a new numbered file: `src/db/migrations/NNN_your_feature_name.sql` (next sequential number).
2. Write **idempotent** SQL (`IF NOT EXISTS`, `ON DUPLICATE KEY UPDATE`, etc.).
3. Run `npm run migrate` to apply it locally.
4. Commit the file with your feature branch.

> ⚠️ **Never edit a migration file that has already been applied** to any shared environment. Always create a new numbered migration instead.

### Syncing an existing (already-populated) database

**Fresh setup?** Skip this section — `npm run migrate` builds the whole schema from scratch, including every column below.

**Already ran migrations before?** The runner applies each file **exactly once** (it skips any name already in `_migrations`). So when we fix a bug or add a column by **editing an existing migration file** — instead of adding a brand-new numbered file — the runner will **not** re-apply it to your database. This is the deliberate trade-off we've made for a few small schema corrections; the canonical `.sql` files stay clean for new teammates, and existing databases are patched once by hand.

This runbook brings a pre-existing database fully in sync **without losing any data**. It is safe to run top-to-bottom, and safe to re-run (every statement is guarded). Run it once whenever you pull changes that touched a previously-applied migration.

#### What has changed (and where it now lives)

| Schema change                                                  | Canonical file (for fresh setups)                              | Why a manual patch is needed                                                                                                                                                                                                                                                |
| -------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `staff.must_reset_password`                                    | `002_staff_and_permissions.sql`                                | Folded in from a now-deleted migration during consolidation                                                                                                                                                                                                                 |
| `staff.branch_id` (+ FK + index)                               | `002_staff_and_permissions.sql`                                | **New:** branch-scoped users — added by editing `002`                                                                                                                                                                                                                       |
| `staff.deactivated_at`                                         | `002_staff_and_permissions.sql`                                | **New:** deactivated timestamp for cleanup job — added by editing `002`; existing databases patch by hand (STEP 1b)                                                                                                                                                         |
| `members.password_hash`, `members.last_login_at`               | `004_members_and_medical.sql`                                  | Folded in from a now-deleted migration during consolidation                                                                                                                                                                                                                 |
| `members.email` unique index                                   | `004_members_and_medical.sql`                                  | Folded in during consolidation                                                                                                                                                                                                                                              |
| `members.membership_plan`                                      | `004_members_and_medical.sql`                                  | Folded in from a now-deleted migration during consolidation                                                                                                                                                                                                                 |
| `members.qr_access_token`, `members.qr_access_token_issued_at` | `004_members_and_medical.sql`                                  | **New:** Epic 6 QR door access — added by editing `004`                                                                                                                                                                                                                     |
| `organizations.notification_*` (4 toggle columns)              | `001_organizations_and_branches.sql`                           | **New:** Company Settings notification toggles (July 2026) — added by editing `001`; existing databases patch by hand (STEP 7) |
| `trainer_profiles.photo_url`                                   | `003_trainer_profiles.sql`                                     | **New:** trainer self-service profile photos — added by editing `003` |
| `workout_plan_exercises.day_label`                             | `020_workout_plans.sql`                                      | **New:** Day labels (e.g. Push, Pull) — added by editing `020`; patch by hand (STEP 2e) |
| `branch_reception_shifts`, `branch_reception_shift_staff`       | `015_shift_schedules.sql`                                      | **New:** reception shift schedules for Staff & HR (July 2026) — added by editing `015`; existing databases patch by hand (STEP 8) |
| `promo_codes.expires_at`                                        | `017_payments_and_billing.sql`                                 | **New:** Expiration date timeline for promo codes — added by editing `017`; existing databases patch by hand (STEP 9) |
| `memberships.payment_method`                                   | `005_membership_packages_and_memberships.sql`                  | **New:** Expanded payment choices (Ethiopian banks) — added by editing `005`; existing databases patch by hand (STEP 10) |
| `body_composition_records.photo_urls` (JSON)                    | `014_body_records.sql`                                         | **New:** multiple progress photos per entry (July 2026) — added by editing `014`; existing databases patch by hand (STEP 11) |
| `trainer_notification_preferences.client_messages`             | `027_notification_preferences.sql`                             | **New:** Message notification preferences for trainer mobile setting (August 2026) — added by editing `027`; existing databases patch by hand (STEP 12) |
| `member_notification_preferences.trainer_messages`             | `027_notification_preferences.sql`                             | **New:** Message notification preferences for member mobile setting (August 2026) — added by editing `027`; existing databases patch by hand (STEP 13) |
| `body_composition_records.muscle_mass_kg`                      | `014_body_records.sql`                                         | **New:** Muscle mass moved to body composition (August 2026) — added by editing `014`; existing databases patch by hand (STEP 14) |
| Role-tagged emails (data rewrite)                              | `002_staff_and_permissions.sql`, `004_members_and_medical.sql` | **New:** every account's email must end with its role's tag (`@owner.app`, `@manager.app`, `@trainer.app`, `@reception.app`, `@member.app`); login enforces it. The rewrite is folded into `002`/`004` for fresh setups; already-migrated databases patch by hand (STEP 2d) |
| Deleted / renumbered migration files                           | —                                                              | `_migrations` tracking rows must be cleaned up                                                                                                                                                                                                                              |

#### Step-by-step

Connect to MySQL first (use your own DB user / database name):

```bash
mysql -u scitech_app -p scitech_valley
```

Then run the following in order. Every statement is **guarded via `information_schema`**, so the whole script is safe to run and re-run.

> **Why not `ADD COLUMN IF NOT EXISTS`?** That syntax is MariaDB-only — standard **MySQL 8/9 rejects it** (`ERROR 1064`). The guarded `PREPARE … EXECUTE` blocks below are the portable equivalent and are what the team actually runs.

```sql
-- ─────────────────────────────────────────────────────────
-- STEP 1 — Patch the `staff` table.
-- ─────────────────────────────────────────────────────────

-- (was 007_add_must_reset_password.sql, now in 002)
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND COLUMN_NAME='must_reset_password');
SET @sql := IF(@c=0,
  'ALTER TABLE staff ADD COLUMN must_reset_password BOOLEAN NOT NULL DEFAULT TRUE',
  'SELECT ''staff.must_reset_password already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- (branch-scoped users — now in 002)
-- Existing staff, including the Owner, keep branch_id = NULL. The Owner is
-- intentionally not tied to a single branch — they operate across all of them.
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND COLUMN_NAME='branch_id');
SET @sql := IF(@c=0,
  'ALTER TABLE staff ADD COLUMN branch_id INT NULL AFTER role_label',
  'SELECT ''staff.branch_id already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- STEP 1b — (deactivated timestamp — now in 002)
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND COLUMN_NAME='deactivated_at');
SET @sql := IF(@c=0,
  'ALTER TABLE staff ADD COLUMN deactivated_at DATETIME NULL DEFAULT NULL AFTER is_active',
  'SELECT ''staff.deactivated_at already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill deactivated_at for existing deactivated users
UPDATE staff SET deactivated_at = created_at WHERE is_active = 0 AND deactivated_at IS NULL;

-- Foreign key to branches. ON DELETE SET NULL keeps the staff record if their branch is removed.
SET @fk := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND CONSTRAINT_NAME='fk_staff_branch');
SET @sql := IF(@fk=0,
  'ALTER TABLE staff ADD CONSTRAINT fk_staff_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL',
  'SELECT ''fk_staff_branch already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Lookup index on branch_id.
SET @idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='staff' AND INDEX_NAME='idx_staff_branch');
SET @sql := IF(@idx=0,
  'ALTER TABLE staff ADD INDEX idx_staff_branch (branch_id)',
  'SELECT ''idx_staff_branch already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 2 — Patch the `members` table.
-- ─────────────────────────────────────────────────────────

-- (was 008_member_auth.sql, now in 004)
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND COLUMN_NAME='password_hash');
SET @sql := IF(@c=0,
  'ALTER TABLE members ADD COLUMN password_hash VARCHAR(255) NULL',
  'SELECT ''members.password_hash already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND COLUMN_NAME='last_login_at');
SET @sql := IF(@c=0,
  'ALTER TABLE members ADD COLUMN last_login_at DATETIME NULL',
  'SELECT ''members.last_login_at already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- (was deleted 012_member_membership_plan.sql, now in 004)
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND COLUMN_NAME='membership_plan');
SET @sql := IF(@c=0,
  'ALTER TABLE members ADD COLUMN membership_plan VARCHAR(100) NULL',
  'SELECT ''members.membership_plan already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Unique index on members.email.
SET @idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
             WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND INDEX_NAME='idx_members_email_unique');
SET @sql := IF(@idx=0,
  'ALTER TABLE members ADD UNIQUE INDEX idx_members_email_unique (email)',
  'SELECT ''idx_members_email_unique already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- (Epic 6 — QR door access, now in 004)
-- The token is issued/regenerated by a separate endpoint; these columns just
-- need to exist for the scan endpoint (POST /api/access/scan) to look up
-- members. The UNIQUE constraint on qr_access_token rides along with the
-- ADD COLUMN, so no separate index statement is needed.
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND COLUMN_NAME='qr_access_token');
SET @sql := IF(@c=0,
  'ALTER TABLE members ADD COLUMN qr_access_token CHAR(64) UNIQUE',
  'SELECT ''members.qr_access_token already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='members' AND COLUMN_NAME='qr_access_token_issued_at');
SET @sql := IF(@c=0,
  'ALTER TABLE members ADD COLUMN qr_access_token_issued_at DATETIME',
  'SELECT ''members.qr_access_token_issued_at already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 2b — Patch the `trainer_profiles` table.
-- ─────────────────────────────────────────────────────────

-- (trainer self-service profile photos — now in 003)
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='trainer_profiles' AND COLUMN_NAME='photo_url');
SET @sql := IF(@c=0,
  'ALTER TABLE trainer_profiles ADD COLUMN photo_url VARCHAR(500) NULL AFTER emergency_contact_phone',
  'SELECT ''trainer_profiles.photo_url already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 2c — Patch the `membership_packages` table.
-- ─────────────────────────────────────────────────────────

-- (package peak-hour windows — now in 005, July 2026)
-- JSON array of daily peak windows, e.g.
-- [{"start_time":"06:00","end_time":"10:00"},{"start_time":"17:00","end_time":"20:00"}].
-- Time outside every window is off-peak. NULL = no windows defined ("all hours").
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='membership_packages' AND COLUMN_NAME='peak_hours');
SET @sql := IF(@c=0,
  'ALTER TABLE membership_packages ADD COLUMN peak_hours JSON NULL AFTER off_peak_access',
  'SELECT ''membership_packages.peak_hours already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 2d — Rewrite emails to role-tagged domains (July 2026).
--           (canonical: end of 002_staff_and_permissions.sql and
--           004_members_and_medical.sql — fresh setups get this
--           automatically; run it here because your database applied
--           those files before the rewrite was added to them.)
--           Data-only: no schema change. Login now REQUIRES the
--           stored email to end with the account's role tag:
--             Owner → @owner.app        Manager → @manager.app
--             Trainer → @trainer.app    Receptionist → @reception.app
--             members → @member.app
--           Each account keeps its username (the part before @);
--           only the domain is replaced. Safe to re-run: rows that
--           already carry the right tag are skipped by the WHERE.
--           (Old addresses still log in via the username fallback,
--           but the stored value must be tagged or auth refuses it.)
-- ─────────────────────────────────────────────────────────

-- Staff: tag from role_label. Unknown roles are left untouched.
UPDATE staff s
JOIN (
  SELECT
    id,
    LOWER(SUBSTRING_INDEX(email, '@', 1)) AS local_part,
    CASE role_label
      WHEN 'Owner'        THEN 'owner.app'
      WHEN 'Manager'      THEN 'manager.app'
      WHEN 'Trainer'      THEN 'trainer.app'
      WHEN 'Receptionist' THEN 'reception.app'
    END AS domain
  FROM staff
) t ON t.id = s.id
SET s.email = CONCAT(
  t.local_part,
  -- De-dup: if an earlier row (lower id) claims the same local@domain, suffix the id.
  IF(
    EXISTS (
      SELECT 1 FROM (SELECT id, email, role_label FROM staff) other
      WHERE other.id < s.id
        AND LOWER(SUBSTRING_INDEX(other.email, '@', 1)) = t.local_part
        AND CASE other.role_label
              WHEN 'Owner'        THEN 'owner.app'
              WHEN 'Manager'      THEN 'manager.app'
              WHEN 'Trainer'      THEN 'trainer.app'
              WHEN 'Receptionist' THEN 'reception.app'
            END = t.domain
    ),
    CONCAT('-', s.id),
    ''
  ),
  '@', t.domain
)
WHERE t.domain IS NOT NULL
  AND s.email NOT LIKE CONCAT('%@', t.domain);

-- Members: everyone gets @member.app (NULL emails stay NULL).
UPDATE members m
JOIN (
  SELECT id, LOWER(SUBSTRING_INDEX(email, '@', 1)) AS local_part
  FROM members
  WHERE email IS NOT NULL
) t ON t.id = m.id
SET m.email = CONCAT(
  t.local_part,
  IF(UPDATE staff s
JOIN (
  SELECT
    id,
    LOWER(SUBSTRING_INDEX(email, '@', 1)) AS local_part,
    CASE role_label
      WHEN 'Owner'        THEN 'owner.app'
      WHEN 'Manager'      THEN 'manager.app'
      WHEN 'Trainer'      THEN 'trainer.app'
      WHEN 'Receptionist' THEN 'reception.app'
    END AS domain
  FROM staff
) t ON t.id = s.id
SET s.email = CONCAT(
  t.local_part,
  -- De-dup: if an earlier row (lower id) claims the same local@domain, suffix the id.
  IF(
    EXISTS (
      SELECT 1 FROM (SELECT id, email, role_label FROM staff) other
      WHERE other.id < s.id
        AND LOWER(SUBSTRING_INDEX(other.email, '@', 1)) = t.local_part
        AND CASE other.role_label
              WHEN 'Owner'        THEN 'owner.app'
              WHEN 'Manager'      THEN 'manager.app'
              WHEN 'Trainer'      THEN 'trainer.app'
              WHEN 'Receptionist' THEN 'reception.app'
            END = t.domain
    ),
    CONCAT('-', s.id),
    ''
  ),
  '@', t.domain
)
WHERE t.domain IS NOT NULL
  AND s.email NOT LIKE CONCAT('%@', t.domain);

-- Members: everyone gets @member.app (NULL emails stay NULL).
UPDATE members m
JOIN (
  SELECT id, LOWER(SUBSTRING_INDEX(email, '@', 1)) AS local_part
  FROM members
  WHERE email IS NOT NULL
) t ON t.id = m.id
SET m.email = CONCAT(
  t.local_part,
  IF(
    EXISTS (
      SELECT 1 FROM (SELECT id, email FROM members) other
      WHERE other.id < m.id
        AND other.email IS NOT NULL
        AND LOWER(SUBSTRING_INDEX(other.email, '@', 1)) = t.local_part
    ),
    CONCAT('-', m.id),
    ''
  ),
  '@member.app'
)
WHERE m.email IS NOT NULL
  AND m.email NOT LIKE '%@member.app';
    EXISTS (
      SELECT 1 FROM (SELECT id, email FROM members) other
      WHERE other.id < m.id
        AND other.email IS NOT NULL
        AND LOWER(SUBSTRING_INDEX(other.email, '@', 1)) = t.local_part
    ),
    CONCAT('-', m.id),
    ''
  ),
  '@member.app'
)
WHERE m.email IS NOT NULL
  AND m.email NOT LIKE '%@member.app';

-- ─────────────────────────────────────────────────────────
-- STEP 2e — Patch the `workout_plan_exercises` table 
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='workout_plan_exercises' AND COLUMN_NAME='day_label');
SET @sql := IF(@c=0,
  'ALTER TABLE workout_plan_exercises ADD COLUMN day_label VARCHAR(100) NULL AFTER day_of_week',
  'SELECT ''workout_plan_exercises.day_label already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 3 — Remove _migrations rows for the deleted files
--           so the runner does not look for files that no
--           longer exist. (No-op if you never had these rows.)
-- ─────────────────────────────────────────────────────────

DELETE FROM _migrations
WHERE name IN (
  '007_add_must_reset_password.sql',
  '008_member_auth.sql'
);

-- ─────────────────────────────────────────────────────────
-- STEP 4 — Rename the _migrations rows that match the
--           files that were renumbered. (No-op if already renamed.)
-- ─────────────────────────────────────────────────────────

UPDATE _migrations SET name = '007_seed_permissions.sql'  WHERE name = '009_seed_permissions.sql';
UPDATE _migrations SET name = '008_member_profiles.sql'   WHERE name = '010_member_profiles.sql';
UPDATE _migrations SET name = '009_schedules.sql'         WHERE name = '011_schedules.sql';

-- ─────────────────────────────────────────────────────────
-- STEP 5 — Patch schedules table (remove capacity/enrolled, add class_date)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='schedules' AND COLUMN_NAME='class_date');
SET @sql := IF(@c=0,
  'ALTER TABLE schedules DROP COLUMN enrolled, DROP COLUMN capacity, ADD COLUMN class_date DATE NOT NULL DEFAULT (CURRENT_DATE)',
  'SELECT ''schedules.class_date already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 6 — Create membership_freeze_requests table (July 2026)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS membership_freeze_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  membership_id INT NOT NULL,
  member_id INT NOT NULL,
  duration_days INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────
-- STEP 7 — Patch the `organizations` table: Company Settings
--           notification toggles (July 2026, now in 001).
--           Without these columns every /api/organization and
--           /api/notifications request fails with
--           ER_BAD_FIELD_ERROR "Unknown column
--           'notification_payment_reminders'".
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='organizations' AND COLUMN_NAME='notification_payment_reminders');
SET @sql := IF(@c=0,
  'ALTER TABLE organizations
     ADD COLUMN notification_payment_reminders TINYINT(1) NOT NULL DEFAULT 1,
     ADD COLUMN notification_staff_leave TINYINT(1) NOT NULL DEFAULT 1,
     ADD COLUMN notification_low_attendance TINYINT(1) NOT NULL DEFAULT 0,
     ADD COLUMN notification_monthly_reports TINYINT(1) NOT NULL DEFAULT 1',
  'SELECT ''organizations.notification_* already exist — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 8 — Create the reception shift tables (July 2026,
--           now in 014). Staff & HR schedules receptionists
--           into their own tables so reception can keep
--           different times from the trainers' shifts.
--           Without these, GET/PUT /api/shift-schedule with
--           kind=reception fails with ER_NO_SUCH_TABLE.
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS branch_reception_shifts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
  period ENUM('Morning', 'Afternoon') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  UNIQUE KEY uq_reception_branch_day_period (branch_id, day_of_week, period)
);

CREATE TABLE IF NOT EXISTS branch_reception_shift_staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shift_id INT NOT NULL,
  receptionist_id INT NOT NULL,
  branch_id INT NOT NULL,
  day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shift_id) REFERENCES branch_reception_shifts(id) ON DELETE CASCADE,
  FOREIGN KEY (receptionist_id) REFERENCES staff(id) ON DELETE CASCADE,
  UNIQUE KEY uq_receptionist_per_day (branch_id, day_of_week, receptionist_id),
  INDEX idx_reception_shift_staff_shift (shift_id)
);

-- ─────────────────────────────────────────────────────────
-- STEP 9 — Add expires_at DATE column to promo_codes (July 2026, now in 016)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='promo_codes' AND COLUMN_NAME='expires_at');
SET @sql := IF(@c=0,
  'ALTER TABLE promo_codes ADD COLUMN expires_at DATE NULL',
  'SELECT ''promo_codes.expires_at already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 10 — Change payment_method from ENUM to VARCHAR(100) on memberships (July 2026, now in 005)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT DATA_TYPE FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='memberships' AND COLUMN_NAME='payment_method');
SET @sql := IF(@c='enum',
  'ALTER TABLE memberships MODIFY COLUMN payment_method VARCHAR(100) NULL',
  'SELECT ''memberships.payment_method already modified — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 11 — Add body_composition_records.photo_urls JSON
--           (July 2026, now in 013). Progress photos are
--           stored as a JSON array of Cloudinary URLs so one
--           entry can hold multiple pictures. Without this,
--           POST/GET body-composition fails with
--           ER_BAD_FIELD_ERROR "Unknown column 'photo_urls'".
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='body_composition_records' AND COLUMN_NAME='photo_urls');
SET @sql := IF(@c=0,
  'ALTER TABLE body_composition_records ADD COLUMN photo_urls JSON NULL AFTER body_fat_percent',
  'SELECT ''photo_urls already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 12 — Patch the `trainer_notification_preferences` table.
--           (added August 2026, now in 027)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='trainer_notification_preferences' AND COLUMN_NAME='client_messages');
SET @sql := IF(@c=0,
  'ALTER TABLE trainer_notification_preferences ADD COLUMN client_messages TINYINT(1) NOT NULL DEFAULT 1',
  'SELECT ''trainer_notification_preferences.client_messages already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 13 — Patch the `member_notification_preferences` table.
--           (added August 2026, now in 027)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='member_notification_preferences' AND COLUMN_NAME='trainer_messages');
SET @sql := IF(@c=0,
  'ALTER TABLE member_notification_preferences ADD COLUMN trainer_messages TINYINT(1) NOT NULL DEFAULT 1 AFTER trainer_updates',
  'SELECT ''member_notification_preferences.trainer_messages already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ─────────────────────────────────────────────────────────
-- STEP 14 — Patch the `body_composition_records` table.
--           (moved muscle_mass_kg to body composition August 2026, now in 013)
-- ─────────────────────────────────────────────────────────
SET @c := (SELECT COUNT(*) FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='body_composition_records' AND COLUMN_NAME='muscle_mass_kg');
SET @sql := IF(@c=0,
  'ALTER TABLE body_composition_records ADD COLUMN muscle_mass_kg DECIMAL(5,2) NULL AFTER body_fat_percent',
  'SELECT ''body_composition_records.muscle_mass_kg already exists — skipped'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

```
-- STEP 11: Add Guest Trainer Specializations
CREATE TABLE guest_trainer_specializations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);
INSERT INTO guest_trainer_specializations (name) VALUES
('Workshop Instructor'),
('Fitness Seminar Speaker'),
('Celebrity Trainer'),
('Body Transformation Coach'),
('Athlete Performance Coach'),
('Yoga Instructor'),
('Nutrition Expert'),
('Rehabilitation Specialist'),
('Combat Sports Coach'),
('Dance Fitness Instructor'),
('Motivational Fitness Coach'),
('Master Trainer'),
('Competition Preparation Coach'),
('Other');
CREATE TABLE guest_trainer_details (
  staff_id INT PRIMARY KEY,
  specialization_id INT,
  CONSTRAINT fk_guest_trainer_staff
    FOREIGN KEY (staff_id)
    REFERENCES staff(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_guest_trainer_specialization
    FOREIGN KEY (specialization_id)
    REFERENCES guest_trainer_specializations(id)
    ON DELETE SET NULL
);


Then run the migration runner to apply any remaining pending files:

-- Trainer Notification Preferences table
CREATE TABLE IF NOT EXISTS trainer_notification_preferences (
  trainer_id INT PRIMARY KEY,
  class_updates TINYINT(1) NOT NULL DEFAULT 1,
  class_assignments TINYINT(1) NOT NULL DEFAULT 1,
  client_assignments TINYINT(1) NOT NULL DEFAULT 1,
  shift_updates TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (trainer_id) REFERENCES staff(id) ON DELETE CASCADE
);


```bash
cd backend
npm run migrate
```

#### Verify

Confirm the patched columns are present:

```sql
SHOW COLUMNS FROM staff LIKE 'branch_id';       -- expect one row
SHOW COLUMNS FROM staff LIKE 'must_reset_password';
SHOW COLUMNS FROM staff LIKE 'deactivated_at';
SHOW COLUMNS FROM members LIKE 'membership_plan';
SHOW COLUMNS FROM members LIKE 'qr_access_token';
SHOW COLUMNS FROM members LIKE 'qr_access_token_issued_at';
SHOW COLUMNS FROM trainer_profiles LIKE 'photo_url';
SHOW COLUMNS FROM membership_packages LIKE 'peak_hours';
SHOW COLUMNS FROM schedules LIKE 'class_date';
SHOW COLUMNS FROM organizations LIKE 'notification_payment_reminders';  -- expect one row (STEP 7)
SHOW TABLES LIKE 'membership_freeze_requests';
SHOW TABLES LIKE 'branch_reception_shift%';     -- expect two rows (STEP 8)
SHOW COLUMNS FROM promo_codes LIKE 'expires_at'; -- expect one row (STEP 9)
SHOW COLUMNS FROM body_composition_records LIKE 'photo_urls'; -- expect one row, Type = json (STEP 11)
SHOW COLUMNS FROM trainer_notification_preferences LIKE 'client_messages'; -- expect one row (STEP 12)
SHOW COLUMNS FROM body_composition_records LIKE 'muscle_mass_kg'; -- expect one row (STEP 14)

-- Role-tagged emails (Step 2d): both counts must be 0, or those accounts cannot log in.
SELECT COUNT(*) AS untagged_staff FROM staff
WHERE role_label IN ('Owner','Manager','Trainer','Receptionist')
  AND email NOT LIKE CONCAT('%@', CASE role_label
        WHEN 'Owner' THEN 'owner.app'   WHEN 'Manager' THEN 'manager.app'
        WHEN 'Trainer' THEN 'trainer.app' ELSE 'reception.app' END);
SELECT COUNT(*) AS untagged_members FROM members
WHERE email IS NOT NULL AND email NOT LIKE '%@member.app';
```


> **Why this approach?** The migration runner skips any file whose name already appears in `_migrations`. The queries above patch the schema with the missing columns and update the tracking records so everything stays in sync — no data is dropped.
>
> ⚠️ Editing an already-applied migration is a **deliberate exception** we take only for small, backward-compatible corrections, and we always document the manual patch here. For any **new** feature that changes the schema, add a new numbered migration instead (see _Adding a new migration_ above).

#### STEP 12 — Forgot-password OTP emails (August 2026)

The old single-shot `/api/auth/forgot-password` endpoint (which reset any account's password with **no verification at all**) has been replaced by a 3-step OTP recovery flow: the user enters their login identifier plus a **real** personal email, receives a 4-digit code there, and trades it for a password reset. If you pulled this branch into an existing checkout, do the following.

##### 1. Install the new backend dependency

The flow sends mail via [`nodemailer`](https://www.npmjs.com/package/nodemailer) (plus `@types/nodemailer` as a dev dependency). Both are already declared in `backend/package.json`, so a plain install picks them up:

```bash
cd backend
npm install
```

(Installing by hand instead: `npm install nodemailer && npm install -D @types/nodemailer`.)

##### 2. Add the SMTP variables to your local `backend/.env`

```env
# SMTP for outgoing mail (forgot-password OTP emails, sent as MyGym)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASSWORD=your_16_char_app_password
SMTP_FROM=MyGym <your_gmail_address@gmail.com>
```

> **Gmail App Password required.** `SMTP_USER` / `SMTP_PASSWORD` must be a real Gmail address plus an **App Password** — *not* the account's normal login password (Gmail rejects that over SMTP). Enable 2-Step Verification on the Google account, then generate a 16-character App Password at <https://myaccount.google.com/apppasswords> and paste it into `SMTP_PASSWORD` (spaces optional).
>
> **No SMTP yet? That's fine for dev.** Leave `SMTP_HOST` empty (or leave the `YOUR_*` placeholders from `.env.example` untouched) and the mailer logs the OTP email to the backend console instead of sending it, so the whole flow stays testable locally. Restart `npm run dev` after editing `.env`.

##### 3. Patch the schema

The six recovery columns live directly in the base `CREATE TABLE` migrations (`002_staff_and_permissions.sql` for `staff`, `004_members_and_medical.sql` for `members`), so a **fresh** database gets them automatically via `npm run migrate`. An **existing** database has already applied those files, so patch it by hand (safe to skip any statement whose column already exists — MySQL will error with "Duplicate column name", which just means it's already there):

```sql
ALTER TABLE staff
  ADD COLUMN personal_email VARCHAR(255) NULL,
  ADD COLUMN otp_hash CHAR(64) NULL,
  ADD COLUMN otp_expires_at DATETIME NULL,
  ADD COLUMN otp_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN reset_token_hash CHAR(64) NULL,
  ADD COLUMN reset_token_expires_at DATETIME NULL,
  ADD INDEX idx_staff_personal_email (personal_email);

ALTER TABLE members
  ADD COLUMN personal_email VARCHAR(255) NULL,
  ADD COLUMN otp_hash CHAR(64) NULL,
  ADD COLUMN otp_expires_at DATETIME NULL,
  ADD COLUMN otp_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN reset_token_hash CHAR(64) NULL,
  ADD COLUMN reset_token_expires_at DATETIME NULL,
  ADD INDEX idx_members_personal_email (personal_email);
```

Verify:

```sql
SHOW COLUMNS FROM staff LIKE 'personal_email';   -- expect one row
SHOW COLUMNS FROM members LIKE 'otp_hash';       -- expect one row
```

The six columns on **both `staff` and `members`**:

| Column                   | Purpose                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `personal_email`         | The real inbox recovery codes are sent to (login emails are role-tagged fakes that can't receive mail). `NULL` until the user first uses the flow — step 1 saves whatever address they enter. |
| `otp_hash`               | SHA-256 hex of the 4-digit code — plaintext OTPs are never stored                                 |
| `otp_expires_at`         | OTP expiry (~10 minutes, single use)                                                              |
| `otp_attempts`           | Failed verify count for the current code; the 5th miss burns the code                             |
| `reset_token_hash`       | SHA-256 hex of the step-3 reset token (256-bit random, single use)                                |
| `reset_token_expires_at` | Reset token expiry (~10 minutes)                                                                  |

##### 4. New API endpoints

All three are public (no auth) and mounted under `/api/auth`:

| Endpoint                                 | Purpose                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `POST /api/auth/forgot-password/request`    | Saves the entered `personalEmail` on the account and emails a 4-digit OTP there (rate-limited: 3 codes per email per hour) |
| `POST /api/auth/forgot-password/verify-otp` | Trades a valid, unexpired OTP for a single-use `resetToken` (max 5 wrong guesses per code)                    |
| `POST /api/auth/forgot-password/reset`      | Trades the `resetToken` for a new password                                                                    |

> **Note on `personal_email`:** you do **not** need to pre-populate it in the database. The user enters their real email in step 1 of the dialog and it is saved on the account automatically (latest entry wins) — possession of that inbox is what authorizes the reset. Accounts without one simply haven't used the flow yet.

##### 5. Test locally end-to-end

**SMTP smoke test** — verifies your `SMTP_*` credentials independently of the app (edit the hardcoded `to:` address in the script to your own inbox first):

```bash
cd backend
node test-email.js
```

**Full flow via the UI** — open `http://localhost:5173/login` (or `/member-login`) and click **Forgot password?**. With SMTP unconfigured, read the OTP from the backend console output.

**Full flow via curl:**

```bash
# Step 1 — request the OTP (identifier = login email or username)
curl -X POST http://localhost:4000/api/auth/forgot-password/request \
  -H "Content-Type: application/json" \
  -d '{"identifier":"jane@owner.app","personalEmail":"you@gmail.com","accountType":"staff"}'

# Step 2 — trade the emailed 4-digit code for a resetToken
curl -X POST http://localhost:4000/api/auth/forgot-password/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"personalEmail":"you@gmail.com","otp":"1234","accountType":"staff"}'

# Step 3 — set the new password using the resetToken from step 2
curl -X POST http://localhost:4000/api/auth/forgot-password/reset \
  -H "Content-Type: application/json" \
  -d '{"resetToken":"<token from step 2>","newPassword":"newpass123","confirmPassword":"newpass123","accountType":"staff"}'
```

Use `"accountType":"member"` for member accounts. Every failure in step 1 (bad format, unknown account) returns the same generic message on purpose, so the endpoint can't be used to probe which accounts exist.

---

## Seed vs Migration — The Golden Rule

> **"Will this data be required for the app to function correctly in production?"**
>
> - **Yes → Migration** (`src/db/migrations/`)
> - **No → Seed** (`src/db/seeds/`) — dev/test environment only

| Data type                  | Where it belongs |
| -------------------------- | ---------------- |
| Table schemas, indexes     | Migration        |
| System permissions / codes | Migration        |
| Default application config | Migration        |
| Fake / demo users          | Seed (dev only)  |
| Test staff accounts        | Seed (dev only)  |
| Test member accounts       | Seed (dev only)  |

The seed runner (`seed.ts`) is **blocked in production** — it exits with an error if `NODE_ENV=production` is set. This prevents any test data from ever touching a production database.

### Running seeds (local dev only)

```bash
cd backend
npm run seed
```

Seeds are tracked in a `_seeds` table so each file runs only once. To force a re-run, delete its row from the `_seeds` table manually.

---

## Backend Scripts

Run these from the `backend/` directory:

| Command           | Purpose                                          |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Start the backend with hot-reload (ts-node-dev)  |
| `npm run migrate` | Apply all pending SQL migrations                 |
| `npm run seed`    | Apply dev/test seed data (blocked in production) |
| `npm run build`   | Compile TypeScript to `dist/`                    |
| `npm start`       | Run compiled output (production)                 |
| `npm test`        | Run test suite                                   |

---

## Frontend Scripts

Run these from the `frontend/` directory:

| Command           | Purpose                                |
| ----------------- | -------------------------------------- |
| `npm run dev`     | Start the Vite development server      |
| `npm run build`   | Type-check and build production bundle |
| `npm run lint`    | Run ESLint across the project          |
| `npm run preview` | Preview the production build locally   |

---

## Authentication

MyGym has two separate authentication flows:

| Role   | Login URL                            | API endpoint                  |
| ------ | ------------------------------------ | ----------------------------- |
| Staff  | `http://localhost:5173/login`        | `POST /api/auth/login`        |
| Member | `http://localhost:5173/member-login` | `POST /api/auth/member/login` |

Both flows issue a **JWT token** stored in the client. The `auth` middleware validates it on every protected route.

### Route guards (frontend)

| Component         | File                             | Purpose                                                 |
| ----------------- | -------------------------------- | ------------------------------------------------------- |
| `ProtectedRoute`  | `src/routes/ProtectedRoute.tsx`  | Redirects unauthenticated users to login                |
| `PublicOnlyRoute` | `src/routes/PublicOnlyRoute.tsx` | Redirects already-logged-in users away from login pages |

---

## Pages Reference

| Page file             | Route           | Who can access |
| --------------------- | --------------- | -------------- |
| `Landing.tsx`         | `/`             | Public         |
| `Login.tsx`           | `/login`        | Public only    |
| `MemberLogin.tsx`     | `/member-login` | Public only    |
| `Dashboard.tsx`       | `/dashboard`    | Staff          |
| `Members.tsx`         | `/members`      | Staff          |
| `MemberHome.tsx`      | `/member-home`  | Members        |
| `Branches.tsx`        | `/branches`     | Staff          |
| `Memberships.tsx`     | `/memberships`  | Staff          |
| `Trainers.tsx`        | `/trainers`     | Staff          |
| `StaffHR.tsx`         | `/staff`        | Staff          |
| `UsersRoles.tsx`      | `/users-roles`  | Staff          |
| `Classes.tsx`         | `/classes`      | Staff          |
| `Attendance.tsx`      | `/attendance`   | Staff          |
| `AnalyticsCRM.tsx`    | `/analytics`    | Staff          |
| `PaymentsBilling.tsx` | `/payments`     | Staff          |
| `Profile.tsx`         | `/profile`      | Staff          |
| `Settings.tsx`        | `/settings`     | Staff          |

---

## shadcn/ui Usage

The project is already configured for shadcn/ui. To add a new component:

```bash
cd frontend
npx shadcn@latest add button card dialog
```

- Primitives land in `frontend/src/components/ui/`.
- Config lives in `frontend/components.json`.
- Mobile hook lives in `frontend/src/hooks/use-mobile.ts`.

---

## Team Collaboration Guide

### Branching strategy

| Branch type | Naming convention             | Example                   |
| ----------- | ----------------------------- | ------------------------- |
| Feature     | `feature/<short-description>` | `feature/member-auth`     |
| Bug fix     | `fix/<short-description>`     | `fix/login-redirect`      |
| Database    | `db/<short-description>`      | `db/add-attendance-table` |
| Release     | `release/<version>`           | `release/1.2.0`           |

### Daily workflow

```bash
# 1. Start by pulling the latest changes
git pull origin main

# 2. Create or switch to your feature branch
git checkout -b feature/your-feature

# 3. Work and commit often with clear messages
git add .
git commit -m "feat: add member password reset flow"

# 4. Before opening a PR, rebase onto the latest main
git fetch origin
git rebase origin/main

# 5. Push and open a pull request
git push -u origin feature/your-feature
```

### Pull request checklist

Before opening a PR, verify:

- [ ] Branch rebased on the latest `main`.
- [ ] New migration file committed (if schema or system data changed).
- [ ] No test or dummy data placed inside migration files.
- [ ] `npm run lint` passes in both `backend/` and `frontend/`.
- [ ] `npm run build` succeeds in both `backend/` and `frontend/`.
- [ ] `npm test` passes.
- [ ] PR description explains **what** changed and **why**.
- [ ] Relevant teammate assigned for review.

### Adding a new page (frontend)

1. Create `frontend/src/pages/YourPage.tsx`.
2. Register the route in `App.tsx`, wrapped in the appropriate guard:
   - Staff page → `<ProtectedRoute>`
   - Member page → `<ProtectedRoute>` with member role check
   - Public page → `<PublicOnlyRoute>` (if it should redirect logged-in users)
3. Add a navigation link in the sidebar or nav component.

### Adding a new API endpoint (backend)

1. Create or update the controller in `backend/src/modules/<feature>/`.
2. Register the route in the module's `.routes.ts` file.
3. Mount the router in `backend/src/app.ts`.
4. Apply the appropriate middleware guard (`authenticateStaff` or `authenticateMember`).
5. Add any new TypeScript types to `backend/src/types/`.

---

## Code Style

- Use **TypeScript** for all new code in both apps.
- Prefer **named exports** over default exports for components and utilities.
- Keep files small and focused — one responsibility per file.
- Use **Zod** for all incoming request body validation on the backend.
- Follow existing naming conventions in the module you are editing.
- Avoid `any` — add a `// TODO: type this properly` comment when it is unavoidable.

---

## Troubleshooting

### Frontend does not start

- Check Node.js version: `node -v` (must be 18.x or 20.x).
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`.
- Check the terminal for TypeScript or ESLint errors.

### Backend cannot connect to MySQL

- Confirm MySQL is running: `mysql -u root -p`.
- Verify `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `backend/.env`.
- Ensure the database user has been granted access to the database.

### Migration fails

- Check if a previous migration failed halfway — inspect the `_migrations` table and remove the failed entry if it was partially applied.
- Make sure all SQL is idempotent (`IF NOT EXISTS`, `ON DUPLICATE KEY UPDATE`).
- Re-run `npm run migrate` after fixing the SQL.

### API calls fail from the frontend

- Confirm `VITE_API_URL` in `frontend/.env.local` points to the running backend.
- Restart the Vite dev server after changing `.env.local`.
- Check that `CORS_ORIGIN` in `backend/.env` matches the frontend origin (`http://localhost:5173`).

### Environment variable changes are not reflected

- Restart the relevant dev server. Environment variables are only read at startup.

---

## Reporting Issues

When filing a bug report or asking for help, always include:

1. The branch name you are working on.
2. Your Node.js version (`node -v`).
3. The exact error message or stack trace.
4. Steps needed to reproduce the issue.

---

## Quick Start (TL;DR)

```bash
# Clone
git clone <repository-url> && cd mygym

# Install
cd backend && npm install
cd ../frontend && npm install

# Configure
cd ../backend
cp .env.example .env          # fill in your DB credentials and secrets
echo "VITE_API_URL=http://localhost:4000" > ../frontend/.env.local

# Database
cd backend
npm run migrate               # apply all migrations (runs everywhere including production)
# npm run seed                # optional: apply dev-only test data (local only, never production)

# Start (two separate terminals)
cd backend && npm run dev
cd ../frontend && npm run dev

# Open in browser
# Staff login:  http://localhost:5173/login
# Member login: http://localhost:5173/member-login

```

### Database Safe Alter Queries for Teammates

If you are pulling updates on an existing local environment, run `npm run migrate` in `backend` or execute these safe queries in MySQL:

```sql
-- 1. Add capacity column to schedules table
ALTER TABLE schedules
  ADD COLUMN IF NOT EXISTS capacity INT NULL DEFAULT NULL AFTER class_date;

-- 2. Add member_id column to trainer_sessions for 1-on-1 client bookings
ALTER TABLE trainer_sessions
  ADD COLUMN IF NOT EXISTS member_id INT NULL AFTER trainer_id;

ALTER TABLE trainer_sessions
  ADD CONSTRAINT fk_trainer_sessions_member
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE;

CREATE INDEX idx_trainer_sessions_member ON trainer_sessions (member_id, session_date);

-- 3. Add trainer_messages column to member_notification_preferences
ALTER TABLE member_notification_preferences
  ADD COLUMN IF NOT EXISTS trainer_messages TINYINT(1) NOT NULL DEFAULT 1 AFTER trainer_updates;
```

## Local Database Setup — Manual SQL

After pulling this branch, run the following SQL queries on your local database:

```sql
-- Task 3: Add contact info columns to organizations table
ALTER TABLE organizations
ADD COLUMN address VARCHAR(255),
ADD COLUMN phone VARCHAR(50),
ADD COLUMN email VARCHAR(255);

-- Task 4: Add image URLs column to schedules table
ALTER TABLE schedules
ADD COLUMN image_urls JSON;

-- Task 5: Allow member workout plans and nullable goals in workout_plans
ALTER TABLE workout_plans MODIFY COLUMN trainer_id INT NULL;
ALTER TABLE workout_plans ADD COLUMN member_id INT NULL AFTER trainer_id;
ALTER TABLE workout_plans ADD CONSTRAINT fk_workout_plans_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE;
ALTER TABLE workout_plans MODIFY COLUMN goal VARCHAR(255) NULL;
ALTER TABLE workout_plan_assignments MODIFY COLUMN trainer_id INT NULL;
```
