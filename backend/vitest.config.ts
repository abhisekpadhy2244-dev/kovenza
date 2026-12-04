import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

if (!existsSync('.env.test')) {
  throw new Error('backend/.env.test is missing. See Part 9A, Step 2.');
}

const testEnv = parse(readFileSync('.env.test'));

// Safety: never run the tests against a real database.
if (!/_test(\?|$)/.test(testEnv.DATABASE_URL ?? '')) {
  throw new Error('DATABASE_URL in .env.test must point to a database whose name ends in "_test".');
}

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: { ...testEnv, NODE_ENV: 'test' },
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});