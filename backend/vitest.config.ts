import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Test configuration below supplies safe values; do not load local secrets from .env.
  envDir: false,
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/globalSetup.ts'],
    // Testi si delijo eno testno bazo, zato se datoteke izvajajo zaporedno.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text-summary', 'html', 'lcovonly'],
      reportOnFailure: true,
    },
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgresql://clubmanager:clubmanager@localhost:5433/clubmanager_test?schema=public',
      SESSION_SECRET: 'testna-skrivnost-za-seje-1234567890',
    },
  },
});
