# MyGym – Test Data Specification

**Document ID:** QA-TDS-001  
**Project:** MyGym – Gym Management System  
**Target Environment:** Isolated MySQL `127.0.0.1:3307` (`mygym_qa_test`) — NEVER `scitech_valley`  
**Date:** 2026-12-30  

---

## 1. Synthetic Organization & Branch Fixtures
| Entity | ID | Name | Details |
|---|---|---|---|
| Organization A (Primary QA) | `1` | `MyGym QA Org` | Currency: `ETB`, Timezone: `Africa/Addis_Ababa` |
| Organization B (Tenant Isolation) | `2` | `Rival Gym Org B` | Currency: `ETB`, Timezone: `Africa/Addis_Ababa` |
| Branch A1 | `1` | `QA Bole Branch` | Org `1`, Active `1`, `06:00:00`–`22:00:00` |
| Branch A2 | `2` | `QA Piassa Branch` | Org `1`, Active `1`, `06:00:00`–`22:00:00` |
| Branch B1 | `3` | `Org B Main Branch` | Org `2`, Active `1` |

## 2. Synthetic Role Accounts (QA Only)
*(Passwords hashed with `bcrypt` cost 10 in fixture script; test password: `QaTest!123`)*

| Alias | Email | Role | Org / Branch | Special State / Purpose |
|---|---|---|---|---|
| `QA_OWNER` | `qaowner@owner.app` | `Owner` | Org 1 / `null` | Full org access |
| `QA_MANAGER` | `qamanager@manager.app` | `Manager` | Org 1 / Branch 1 | Branch-locked manager |
| `QA_RECEP` | `qareception@reception.app` | `Receptionist` | Org 1 / Branch 1 | Front-desk operations |
| `QA_TRAINER_1` | `qatrainer1@trainer.app` | `Trainer` | Org 1 / Branch 1 | Active trainer with profile |
| `QA_TRAINER_2` | `qatrainer2@trainer.app` | `Trainer` | Org 1 / Branch 2 | Cross-branch isolation tests |
| `QA_GUEST` | `qaguest@guesttrainer.app` | `Guest Trainer` | Org 1 / Branch 1 | Login must be denied |
| `QA_INACTIVE_STAFF` | `qainactive@reception.app` | `Receptionist` | Org 1 / Branch 1 | `is_active = 0` (login denied) |
| `QA_OWNER_B` | `qaownerb@owner.app` | `Owner` | Org 2 / `null` | Cross-org IDOR testing |
| `QA_MEMBER_1` | `qamember1@member.app` | `Member` | Org 1 / Branch 1 | Active member, assigned `QA_TRAINER_1`, `personal_email` set |
| `QA_MEMBER_2` | `qamember2@member.app` | `Member` | Org 1 / Branch 2 | Unassigned member (same first name `Alex` as Member 3 for leak test) |
| `QA_MEMBER_3` | `qamember3@member.app` | `Member` | Org 1 / Branch 1 | First name `Alex` (1-on-1 session privacy test) |
| `QA_MEMBER_INACTIVE` | `qainactivemem@member.app` | `Member` | Org 1 / Branch 1 | `status = 'inactive'` (login denied) |

## 3. Domain Test Datasets (Equivalence Partitions & Boundary Values)
- **Membership Packages (Branch 1):**
  - `PKG_STD`: 30 days, `2000.00 ETB`, peak + off-peak, `class_access_level: 'basic'`
  - `PKG_VIP`: 90 days, `5000.00 ETB`, peak + off-peak, `class_access_level: 'unlimited'`
  - `PKG_PEAK_ONLY`: 30 days, `1500.00 ETB`, `peak_access: true`, `off_peak_access: false`, `peak_hours: [{ start: '09:00', end: '12:00' }]`
- **Promo Codes (Branch 1 & 2):**
  - `QA10`: Branch 1, `10.00%`, active, future expiry (valid)
  - `QA15`: Branch 1, `15.00%` (upper boundary)
  - `QAEXP`: Branch 1, `10.00%`, past expiry `2025-01-01` (expired)
  - `QAB2`: Branch 2, `10.00%`, active (cross-branch target)
- **Boundary Inputs:**
  - Passwords: `""`, `"12345"` (5 chars, invalid), `"123456"` (6 chars, min valid)
  - Promo discounts: `0`, `-5`, `15.00` (max valid), `15.01` (invalid > 15%), `100`
  - Freeze durations: `14` (invalid), `15` (valid), `30` (valid), `45` (invalid)
  - Ratings: `0` (invalid), `1` (min valid), `5` (max valid), `6` (invalid)
  - Messages: `""` (invalid), `"A"` (1 char), `2000` chars (max valid), `2001` chars (invalid)
  - Security payloads: `' OR '1'='1`, `<script>alert(1)</script>`, `javascript:alert(1)`
