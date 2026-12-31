import { defineConfig } from 'vitest/config';
import path from 'node:path';

const root = import.meta.dirname;
// BEFORE_FIX=1 swaps in the two files with DEF-004 / DEF-005 put back.
const beforeFix = process.env.BEFORE_FIX === '1';
const swap = beforeFix
  ? [
      { find: /^.*\/memberships\.status$/, replacement: path.join(root, 'before-fix/memberships.status.ts') },
      { find: /^.*\/class-bookings\.service$/, replacement: path.join(root, 'before-fix/class-bookings.service.ts') },
    ]
  : [];

export default defineConfig({
  server: {
    fs: {
      allow: ['..'],
    },
  },
  resolve: {
    alias: [
      ...swap,
      { find: '../../../frontend/node_modules/axios', replacement: 'axios' },
      { find: /^(\.\.\/)+backend\/src\/(.*)/, replacement: path.join(root, 'backend/src/$2') },
      { find: /^(\.\.\/)+frontend\/src\/(.*)/, replacement: path.join(root, 'frontend/src/$2') },
      { find: /^@\//, replacement: path.join(root, 'frontend/src') + '/' },
    ],
  },
  test: {
    projects: [
      { extends: true, test: { name: 'backend', environment: 'node', include: ['../unit/backend/**/*.test.ts'] } },
      { extends: true, test: { name: 'frontend', environment: 'jsdom', include: ['../unit/frontend/**/*.test.ts'] } },
    ],
    coverage: { provider: 'v8', reporter: ['text', 'json-summary'], include: ['backend/src/{modules,utils,middleware}/**/*.ts', 'frontend/src/lib/*.ts'] },
  },
});
