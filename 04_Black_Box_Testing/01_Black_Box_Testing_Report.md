# Black-Box Testing Report

**Document ID:** QA-BB-001  
**Project:** MyGym – Gym Management System  
**Primary Testers:** Roba Rikita, Lidet Admassu  
**Independent Reviewer:** Eyuel Getachew  
**Date:** 2026-12-30  

---

## 1. Black-Box Techniques Applied
All six required black-box test design techniques were applied without relying on internal code paths:
1. **Equivalence Partitioning (EP)** — Valid vs invalid input classes (empty fields, invalid role email domains, valid/expired promo codes).
2. **Boundary Value Analysis (BVA)** — Exact boundary limits on passwords (`5` vs `6` chars), promo discount % (`0`, `0.01`, `15`, `15.01`), freeze durations (`15`, `20`, `30`), trainer ratings (`0`, `1`, `5`, `6`), and chat message lengths (`0`, `2000`, `2001`).
3. **Decision Table Testing (DT)** — Cross-branch membership assignment, QR gate access eligibility (Membership Status x Time Window x Branch).
4. **State Transition Testing (ST)** — Membership lifecycle (`None -> Active -> Frozen -> Cancelled`; forbidden `Frozen -> Upgrade`).
5. **Error Guessing (EG)** — Duplicate phone/email registration, non-numeric `:id` params, Add vs Edit form inconsistencies.
6. **Use Case Testing (UC)** — Invalid login UI feedback, Receptionist billing workflow, Member end-to-end journey.

---

## 2. Black-Box Execution Results (`04_Black_Box_Testing/run_black_box_tests.mjs` & Integration Suites)

| Black-Box ID | Technique | Module | Test Input / Condition | Expected Result | Actual Observed Result | Status | Evidence |
|---|---|---|---|---|---|---|---|
| **BB-EP-01** | Equivalence Partitioning | Auth | Empty `{ email: "", password: "" }` | HTTP `400` Bad Request | `HTTP 400: Invalid login payload` | **PASS** | `black_box_exec.log` |
| **BB-EP-02** | Equivalence Partitioning | Members | Non-member domain `bad@gmail.com` | HTTP `400` domain tag error | `HTTP 400: Member emails must end with @member.app` | **PASS** | `black_box_exec.log` |
| **BB-EP-03** | Equivalence Partitioning | Promo Codes | Active branch promo `QA10` | HTTP `200` with `discount_percent: 10` | `HTTP 200: discount=10` | **PASS** | `black_box_exec.log` |
| **BB-BVA-01** | Boundary Value Analysis | Promo Codes | `discount_percent`: `0`, `0.01`, `15`, `15.01` | `400`, `201`, `201`, `400` | `400, 201, 201, 400` (initial clean run; `409` on re-run without reseed due to existing promo code) | **PASS** | `black_box_exec.log` / `03_core_modules_integration.test.ts` |
| **BB-BVA-02** | Boundary Value Analysis | Messages | Body length: `0`, `2000`, `2001` chars | `400`, `201`, `400` | `400, 201, 400` | **PASS** | `black_box_exec.log` |
| **BB-BVA-03** | Boundary Value Analysis | Auth (`TC-008`) | Password change: `5` chars vs `6` chars | `400` then `200` | `400` then `200` | **PASS** | `backend_all_initial_with_cov.log` |
| **BB-BVA-04** | Boundary Value Analysis | Trainer Reviews (`TC-037`) | Rating: `0`, `1`, `5`, `6` | `0`/`6` -> `400`; `1`/`5` -> `200` | `0` -> `400`, `6` -> `400`, `5` -> `200` | **PASS** | `03_core_modules_integration.test.ts` |
| **BB-DT-01** | Decision Table | Memberships / QR (`TC-029`) | Active QR scan-in -> scan-out -> frozen QR scan | `checked_in` (`200`), `checked_out` (`200`), frozen denied (`403`) | Active toggled in/out; frozen denied after fix (`500` on expired promo prior to fix) | **FAIL** *(Initial)* -> **PASS** *(Retest)* | `DEF-011` |
| **BB-ST-01** | State Transition | Memberships (`TC-026`) | `Active -> Freeze(15d) -> Attempt Upgrade -> Cancel` | Freeze `20d` -> `400`; Freeze `15d` -> `201`; Upgrade while frozen -> `409`; Cancel -> `200` | Verified exact state transitions | **PASS** *(after `DEF-011` fix)* | `03_core_modules_integration.test.ts` |
| **BB-EG-01** | Error Guessing | Members | Duplicate phone `+251911220001` | HTTP `409` Conflict | `HTTP 409: A member with this phone number already exists` | **PASS** | `black_box_exec.log` |
| **BB-EG-02** | Error Guessing | Members | Non-numeric `:memberId = "abc"` | HTTP `400` Bad Request | `HTTP 400: Invalid member id` | **PASS** | `black_box_exec.log` |
| **BB-EG-03** | Error Guessing / UI | Branches UI | Compare Add vs Edit Branch Phone validation | Consistent `required` attribute & labels | `addPhoneReq=false`, Edit phone input lacked `id`/`name`/`placeholder` (`required=true` in `Branches.tsx:163`) | **FAIL** | `DEF-018`, `03_add_branch_dialog.png`, `04_edit_branch_dialog.png` |
| **BB-UC-01** | Use Case (Negative UI) | Auth UI | Submit wrong password on `/login` | Clear error toast/message, stay on `/login` | `"Invalid email or password"` toast displayed | **PASS** | `01_login_invalid_error.png` |

---

## 3. Screenshot Evidence Index (`04_Black_Box_Testing/screenshots/`)
- `01_login_invalid_error.png` — Negative login feedback on `/login`
- `02_branches_list.png` — Branches management table
- `03_add_branch_dialog.png` — Add Branch modal (Phone optional)
- `04_edit_branch_dialog.png` — Edit Branch modal (Phone required + unassociated labels)
