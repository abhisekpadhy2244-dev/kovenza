import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';

const env = { ...process.env, ...parse(readFileSync('.env.test')) } as NodeJS.ProcessEnv;

if (!/_test(\?|$)/.test(env.DATABASE_URL ?? '')) {
  console.error('Refusing to run: DATABASE_URL must point to a database whose name ends in "_test".');
  process.exit(1);
}

console.log('Applying migrations to the test database...');
execSync('npx prisma migrate deploy', { stdio: 'inherit', env });

console.log('Seeding roles, categories, services and industries...');
execSync('npx tsx prisma/seed.ts', { stdio: 'inherit', env });

console.log('Test database is ready.');