# MyGym – Risk Assessment Document

**Document ID:** QA-RSK-001  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

| Risk ID | Risk Description | Likelihood | Impact | Risk Level | Mitigation / Contingency | Owner |
|---|---|---|---|---|---|---|
| **RSK-01** | `009_schedules.sql:16` SQL syntax error blocks fresh DB migration on isolated test MySQL | High (Confirmed) | Critical | **Critical** | Verify failure in fresh migration test first, log P0 defect (`DEF-001`), apply minimal fix on `qa-testing` branch to unblock test DB, retest migration | Eyuel Getachew |
| **RSK-02** | Missing backend role checks allow lower-privileged staff/members to access admin/financial/medical routes | High (Confirmed) | Critical | **Critical** | Execute systematic RBAC & IDOR matrix tests across all 26 modules; log defects & evidence | Ermias Mulugeta |
| **RSK-03** | Live `scitech_valley` DB lacks 3 repo tables (`guest_trainer_*`, `membership_freeze_requests`) | High (Confirmed) | High | **High** | Document schema drift in DB Analysis & Defect Register; test clean repo schema in isolated MySQL `3307` | Eyuel Getachew |
| **RSK-04** | Non-transactional financial/state updates allow double-approval or double-renewal race conditions | Medium | High | **High** | Write concurrency integration tests against `/freeze-requests/:id/review` & `/verify-otp` | Frehiwot Zerihun |
| **RSK-05** | Accidentally mutating existing `scitech_valley` database during test runs | Low | Critical | **Critical** | Point all test `.env` / runners exclusively to `127.0.0.1:3307` (`mygym_qa_test`) and assert `DB_PORT === 3307` in test setup | Ermias Mulugeta |
| **RSK-06** | Mobile native runtime unavailable (`mobile/node_modules` missing, no Android/iOS emulator) | High (Confirmed) | Medium | **Medium** | Mark mobile runtime tests `Blocked`; conduct complete line-by-line static & security audit of `mobile/src/` | Roba Rikita |
| **RSK-07** | External Cloudinary & Gmail SMTP credentials are placeholders in `.env` | High (Confirmed) | Low | **Low** | Test local Multer limits/validation and console-fallback OTP delivery; document external bounds | Lidet Admassu |
| **RSK-08** | Frontend 114 ESLint errors & broken `/classes` link degrade UI stability and maintainability | High (Confirmed) | High | **High** | Preserve baseline ESLint JSON, verify runtime impact in Playwright/manual tests, log UI defects | Lidet Admassu |
