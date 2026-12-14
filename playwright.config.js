import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './frontend/tests',
  testMatch: '**/*.e2e.{js,mjs,ts}',
  use: {
    baseURL: 'http://localhost:5173',
  },
});
