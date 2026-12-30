import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['../06_Automated_Testing/unit/backend/**/*.test.ts', '../06_Automated_Testing/integration/**/*.test.ts', '../06_Automated_Testing/security/**/*.test.ts'],
    testTimeout: 20000,
    hookTimeout: 60000,
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'json-summary', 'html'],
      reportsDirectory: '../06_Automated_Testing/coverage/backend',
      include: ['src/**/*.ts'],
      exclude: ['src/db/**', 'src/server.ts', 'src/**/*.types.ts', 'src/types/**'],
    },
  },
});
