# Tester Responsibility Matrix (RACI)

**Document ID:** QA-TM-002  
**Legend:** **R** = Responsible (Executes), **A** = Accountable (Approves), **C** = Consulted / Peer Reviewer, **I** = Informed  

| QA Activity / Deliverable | Ermias Mulugeta (Lead/Sec) | Lidet Admassu (Frontend/UX) | Eyuel Getachew (DB/Integ) | Frehiwot Zerihun (Auto/Perf) | Roba Rikita (Manual/UAT) |
|---|---|---|---|---|---|
| Project Analysis & FRS/NFRS | A / R | R | R | R | R |
| IEEE 829 Test Plan & Strategy | A / R | C | C | C | C |
| Tooling Setup (Vitest, Playwright, ESLint) | A | C | C | R | I |
| Database Migration & Integrity Testing | C | I | R | C | I |
| Auth, JWT, OTP & Security Testing | A / R | C | C | C | I |
| Backend Module Integration Testing | C | I | R | R | C |
| White-Box CFG & Coverage Testing | C | I | C | R | I |
| Black-Box (EP/BVA/State/Decision) Testing | C | R | R | C | R |
| Playwright E2E Automation | C | C | I | R | C |
| Manual Functional, UI/UX & Responsive Testing | I | R | I | I | R |
| Performance & Concurrency Benchmarking | C | I | C | R | I |
| Defect Triage, Fix Verification & Regression | A / R | R | R | R | R |
| ISO 9126 Quality Evaluation & Final Report | A / R | C | C | R | C |
