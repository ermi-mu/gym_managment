# Tool Execution Evidence Summary

**Document ID:** QA-TL-002  
**Project:** MyGym – Gym Management System  
**Date:** 2026-12-30  

| Tool | Execution Command | Output / Evidence Artifacts | Key Observed Result |
|---|---|---|---|
| **Vitest (`backend`)** | `cd backend && ./node_modules/.bin/vitest run --coverage` | `06_Automated_Testing/logs/backend_regression.log`, `coverage/backend-regression/coverage-summary.json` | Initial: `45/63` pass (`18` fail). Regression: **66/66 pass (8/8 files)**; `31.01%` stmts, `22.69%` branches overall (`100%` on critical pure units). |
| **Vitest (`frontend`)** | `cd frontend && ./node_modules/.bin/vitest run ../06_Automated_Testing/unit/frontend --coverage` | `06_Automated_Testing/logs/frontend_unit_regression.log`, `coverage/frontend/coverage-summary.json` | **7/7 pass (1/1 file)**; `29.42%` `src/lib` stmts (`91.66%` `permissions.ts`, `85.71%` `membership.ts`). |
| **Playwright + Chrome** | `node 06_Automated_Testing/e2e/run_e2e_and_manual_capture.mjs` | `06_Automated_Testing/logs/playwright_e2e_regression.json`, `06_Automated_Testing/screenshots/*.png` (8 PNGs) | Initial: `5/9` pass. Regression: **8/9 pass** (`TC-048-A11Y` `unlabeledInputs` reduced from `7` to `1`). |
| **Black-Box Runner** | `node 04_Black_Box_Testing/run_black_box_tests.mjs` | `04_Black_Box_Testing/black_box_regression.log`, `04_Black_Box_Testing/screenshots/*.png` (4 PNGs) | Initial: `7/9` pass. Regression: **9/9 pass (100%)**. |
| **ESLint (`frontend`)** | `cd frontend && npx eslint . -f json > ../03_Testing_Tools/frontend_eslint_baseline.json` | `03_Testing_Tools/frontend_eslint_baseline.json` | `199` files scanned: **124 problems (114 errors, 10 warnings across 51 files)**. |
| **TypeScript (`tsc`)** | `npx tsc --noEmit` (`backend` & `frontend`) | `task-50` & `task-465` logs | `backend` exit `0`, `frontend` exit `0` (post-fix); `mobile` `tsc` blocked (`node_modules` absent). |
| **npm audit** | `npm audit --json` (`backend`, `frontend`, `mobile`) | `08_Security_Performance_Testing/*_npm_audit.json` | `backend`: `15` (2 crit), `frontend`: `40` (3 crit), `mobile`: `34` (2 crit). |
| **Perf Benchmark** | `node 08_Security_Performance_Testing/perf_benchmark.mjs` | `08_Security_Performance_Testing/perf_results.json` | `p50 = 2.07–14.80 ms`, `20x` concurrency = `392.16 req/s`, `0` errors. |
