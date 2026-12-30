# White-Box Testing: Control Flow Graphs, Cyclomatic Complexity & Basis Path Analysis

**Document ID:** QA-WB-001  
**Project:** MyGym – Gym Management System  
**Primary Tester:** Frehiwot Zerihun  
**Independent Reviewer:** Ermias Mulugeta  
**Date:** 2026-12-30  

---

## 1. Overview & Selected Functions

Four critical functions with meaningful decision logic were selected from the actual source code for formal White-Box testing (code inspection, Control Flow Graph (CFG) construction, Cyclomatic Complexity $V(G)$, independent basis paths, statement/branch coverage, and Vitest execution):

1. `computeMembershipStatus` (+ helpers `frozenDays`, `isActiveFreeze`) — `backend/src/modules/memberships/memberships.status.ts:87-138`
2. `parseSessionStart` — `backend/src/modules/class-bookings/class-bookings.service.ts:53-72`
3. `parseSessionEnd` — `backend/src/modules/class-bookings/class-bookings.service.ts:74-96`
4. `getUnlockedMilestones` — `backend/src/modules/member-profile/progress.service.ts:14-24`

---

## 2. Function 1: `computeMembershipStatus` (`memberships.status.ts:113-138`)

### Description
Pure, DB-free function that computes a membership's runtime status (`'cancelled' | 'frozen' | 'active' | 'expired'`), `coveredThrough` date (extended by freeze days), and `renewalStart` date using `Africa/Addis_Ababa` (`UTC+03:00`) calendar-day math.

### Control Flow Graph (including helper predicates)
```mermaid
flowchart TD
  N1([N1: Entry - toCalendarDay, parseDate]) --> N2{N2: more freezes?}
  N2 -- yes --> N3{N3: freeze.endDate truthy?}
  N3 -- yes --> N4[N4: end = parseDate endDate]
  N3 -- no --> N5[N5: end = today]
  N4 --> N6{N6: days > 0?}
  N5 --> N6
  N6 -- yes --> N7[N7: add days]
  N6 -- no --> N8[N8: add 0]
  N7 --> N2
  N8 --> N2
  N2 -- no --> N9[N9: compute coveredThrough, renewalStart]
  N9 --> N10{N10: cancelledAt !== null?}
  N10 -- yes --> N11[N11: status = cancelled]
  N10 -- no --> N12{N12: activeFreeze exists?}
  N12 -- yes --> N13[N13: status = frozen]
  N12 -- no --> N14{N14: today <= coveredThrough?}
  N14 -- yes --> N15[N15: status = active]
  N14 -- no --> N16[N16: status = expired]
  N11 --> N17([N17: Return status, coveredThrough, renewalStart])
  N13 --> N17
  N15 --> N17
  N16 --> N17
```

### CFG Metrics (`computeMembershipStatus` + `frozenDays` + `isActiveFreeze`)
- **Inside `computeMembershipStatus` alone (`L113-138`):**
  - Nodes ($N$): `11`, Edges ($E$): `14`, Predicate nodes ($P$): `4` (`reduce` callback call, `cancelledAt !== null`, `freezes.some(...)`, `today <= coveredThrough`).
  - $V(G) = E - N + 2 = 14 - 11 + 2 = 5$ (including `isActiveFreeze` 3 predicates + `frozenDays` 2 predicates = **10** total combined basis paths across the status calculation unit).
- **Combined Status Calculation Unit (`L87-138`):**
  - Nodes ($N$): `22`, Edges ($E$): `30`
  - Cyclomatic Complexity: $V(G) = E - N + 2 = 30 - 22 + 2 = \mathbf{10}$ (equivalently $9$ binary decision points $+ 1 = 10$).

### Independent Execution Paths & Test Mapping (`06_Automated_Testing/unit/backend/memberships_status.whitebox.test.ts`)
1. **Path 1 (`cancelledAt !== null`):** Cancelled overrides active dates and open freeze -> `'cancelled'`.
2. **Path 2 (`cancelledAt === null`, `isActiveFreeze` true via `endDate === null`):** Open freeze covering today -> `'frozen'`.
3. **Path 3 (`cancelledAt === null`, `isActiveFreeze` true via `endDate >= today`):** Closed freeze covering today -> `'frozen'`.
4. **Path 4 (`start > today`, `endDate` future):** Future scheduled freeze -> `'active'`, `0` frozen days expected. *(Defect `DEF-004` exposed: `frozenDays` returned 6 days instead of 0!)*
5. **Path 5 (`start > today`, `endDate === null`):** Future open freeze -> negative diff clamped to `0` (`days > 0` false branch).
6. **Path 6 (Past closed freeze, `today <= coveredThrough`):** Freeze expired earlier, membership extended & still active -> `'active'`.
7. **Path 7 (Exact boundary `today === coveredThrough`):** Last valid day -> `'active'`.
8. **Path 8 (`today > coveredThrough`):** Day after last valid day -> `'expired'`.

---

## 3. Function 2: `parseSessionStart` (`class-bookings.service.ts:53-72`)

### Description
Parses `classDate` (`YYYY-MM-DD`) and the start portion of `scheduleTime` (`"09:30 AM – 10:30 AM"`) into a local `Date`, handling 12-hour AM/PM conversion and returning `null` on invalid inputs.

### Control Flow Graph
```mermaid
flowchart TD
  S1([S1: Split scheduleTime, exec timeMatch & dateMatch]) --> S2{S2: !timeMatch OR !dateMatch?}
  S2 -- yes --> S3([S3: return null])
  S2 -- no --> S4{S4: hour<1 OR hour>12 OR min>59?}
  S4 -- yes --> S3
  S4 -- no --> S5{S5: hour === 12?}
  S5 -- yes --> S6[S6: hour = isPm ? 12 : 0]
  S5 -- no --> S7{S7: isPm?}
  S7 -- yes --> S8[S8: hour += 12]
  S7 -- no --> S9[S9: keep AM hour]
  S6 --> S10([S10: return new Date])
  S8 --> S10
  S9 --> S10
```

### CFG Metrics (`L53-72`)
- **Nodes ($N$):** `10`
- **Edges ($E$):** `13` (expanding compound `||` conditions yields 4 additional atomic decision edges -> 7 condition branches total)
- **Cyclomatic Complexity:**
  - Structural CFG: $V(G) = 13 - 10 + 2 = \mathbf{5}$
  - Condition-expanded $V(G)$: $7 + 1 = \mathbf{8}$

### Independent Paths Tested (`class_bookings_parsers.whitebox.test.ts`)
1. Invalid date / missing AM-PM (`!timeMatch || !dateMatch` true) -> `null`.
2. Out-of-bounds `hour < 1` (`00:30 AM`), `hour > 12` (`13:00 PM`), `minute > 59` (`09:60 AM`) -> `null`.
3. `hour === 12` with `AM` (`12:00 AM` -> `00:00`).
4. `hour === 12` with `PM` (`12:45 PM` -> `12:45`).
5. Standard `AM` (`09:30 AM` -> `09:30`).
6. Standard `PM` (`06:15 PM` -> `18:15`).

---

## 4. Function 3: `parseSessionEnd` (`class-bookings.service.ts:74-96`)

### Description
Parses the end portion of `scheduleTime`, intending to fall back to `parseSessionStart + 1 hour` when no explicit end time is present.

### Control Flow Graph
```mermaid
flowchart TD
  E1([E1: Split scheduleTime, pick endPart]) --> E2{E2: !timeMatch OR !dateMatch?}
  E2 -- yes --> E3{E3: start = parseSessionStart?}
  E3 -- non-null --> E4([E4: return start + 1h])
  E3 -- null --> E5([E5: return null])
  E2 -- no --> E6{E6: hour<1 OR hour>12 OR min>59?}
  E6 -- yes --> E5
  E6 -- no --> E7{E7: hour === 12?}
  E7 -- yes --> E8[E8: hour = isPm ? 12 : 0]
  E7 -- no --> E9{E9: isPm?}
  E9 -- yes --> E10[E10: hour += 12]
  E9 -- no --> E11[E11: keep AM hour]
  E8 --> E12([E12: return new Date])
  E10 --> E12
  E11 --> E12
```

### CFG Metrics (`L74-96`)
- **Nodes ($N$):** `12`
- **Edges ($E$):** `16`
- **Cyclomatic Complexity:** Structural $V(G) = 16 - 12 + 2 = \mathbf{6}$ (Condition-expanded: $\mathbf{10}$).
- **White-Box Inspection & Execution Defect Exposed (`DEF-005`):**
  1. `const endPart = (parts[1] || parts[0])?.trim()` falls back to `parts[0]` (the start time!) when no delimiter exists, so `'08:30 AM'` returns `08:30` instead of `09:30` (`start + 1h`).
  2. When `endPart` has an out-of-range time (`'09:00 AM - 13:00 PM'`), `if (hour < 1 || hour > 12 || minute > 59) return null;` returns `null` directly instead of falling back to `start + 1h`.

---

## 5. Function 4: `getUnlockedMilestones` (`progress.service.ts:14-24`)

### Description
Determines which goal progress milestones (`[10, 25, 49, 50, 75, 99, 100]`) have been unlocked for a member's `progressPercent`.

### Control Flow Graph
```mermaid
flowchart TD
  M1([M1: unlocked = empty]) --> M2{progress > 0?}
  M2 -- T --> M2a[push 10] --> M3{progress > 10?}
  M2 -- F --> M3
  M3 -- T --> M3a[push 25] --> M4{progress > 25?}
  M3 -- F --> M4
  M4 -- T --> M4a[push 49] --> M5{progress >= 50?}
  M4 -- F --> M5
  M5 -- T --> M5a[push 50] --> M6{progress > 50?}
  M5 -- F --> M6
  M6 -- T --> M6a[push 75] --> M7{progress > 75?}
  M6 -- F --> M7
  M7 -- T --> M7a[push 99] --> M8{progress >= 100?}
  M7 -- F --> M8
  M8 -- T --> M8a[push 100] --> M9([M9: return unlocked])
  M8 -- F --> M9
```

### CFG Metrics (`L14-24`)
- **Nodes ($N$):** `16`, **Edges ($E$):** `22`, **Predicate Nodes ($P$):** `7`
- **Cyclomatic Complexity:** $V(G) = 22 - 16 + 2 = \mathbf{8}$
- **Coverage Result (from Vitest V8):** **100% Statements, 100% Branches, 100% Functions** across `progress.service.ts` pure functions (`TC-018`: 9/9 tests passed).
