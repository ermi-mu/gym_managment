# Individual Tester Performance and Responsibility Report

**Document ID:** QA-DEL-IND-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

---

## Team Execution & Contribution Summary

| Tester Name | Role | Assigned Cases (Primary) | Peer Reviews Completed | Executed / Pass / Fail / Blocked (Post-Fix) | Defects Discovered | Key Deliverables Produced |
|---|---|---|---|---|---|---|
| **Ermias Mulugeta** | Test Lead & Backend/Security Tester | `19` (`TC-002`..`007`, `009`, `011`, `013`, `019`, `020`, `023`, `028`, `032`, `034`, `035`, `038`, `039`, `041`) | `13` (`PR-001`, `003`, `005`, `007`, `008`) | `19 / 19 / 0 / 0` (`100%`) | `10` (`DEF-003`, `006`, `007`, `008`, `009`, `012`, `014`, `020`, `024`, `025`) | IEEE 829 Test Plan, RBAC/IDOR & Auth Security Suites, Security Testing Report, ISO 9126 Sign-off |
| **Lidet Admassu** | Frontend & UI/UX Tester | `4` (`TC-044`, `046`, `047`, `048`) | `7` (`PR-002`, `PR-007`) | `4 / 3 / 1* / 0` (*`TC-048` partial: `GlobalSearch` input unlabeled) | `4` (`DEF-015`, `016`, `017`, `018`) | UI/UX & Accessibility Checks, Responsive Screenshots, Frontend Defect Evidence |
| **Eyuel Getachew** | Database & Integration Tester | `9` (`TC-001`, `012`, `014`, `017`, `021`, `025`, `029`, `033`, `040`) | `13` (`PR-002`, `PR-006`, `PR-007`) | `9 / 9 / 0 / 0` (`100%`) | `3` (`DEF-001`, `002`, `011`) | Database Analysis (`53` repo vs `52` live tables), Isolated MySQL `3307` Migration Verification, Integration Suites |
| **Frehiwot Zerihun** | Automation & Performance Tester | `12` (`TC-010`, `015`, `018`, `024`, `027`, `031`, `036`, `042`, `043`, `045`, `050`, `051`) | `5` (`PR-001`, `PR-005`, `PR-006`) | `12 / 11 / 1* / 0` (*`TC-051` ESLint `114` errors & `npm audit` CVEs) | `5` (`DEF-004`, `005`, `010`, `013`, `019`) | Vitest + Playwright Setup, White-Box CFGs (`V(G)`), V8 Coverage Reports, Performance & Concurrency Benchmarks |
| **Roba Rikita** | Manual, Functional & Acceptance Tester | `8` (`TC-008`, `016`, `022`, `026`, `030`, `037`, `049`, `052`) | `13` (`PR-004`, `006`) | `8 / 7 / 0 / 1` (`TC-052` Mobile runtime blocked) | `3` (`DEF-021`, `022`, `023`) | Black-Box EP/BVA/State/Error Guessing Suite, Manual Acceptance Screenshots, Mobile Static Security Audit |

**Total Accounted Test Cases:** `19 + 4 + 9 + 12 + 8 = 52` (`49` Pass, `2` Fail, `1` Blocked post-fix).  
**Total Defects Logged:** `10 + 4 + 3 + 5 + 3 = 25` (`16` Closed, `1` Reopened, `8` Assigned/Open).
