import { execFileSync } from 'child_process';
import { join } from 'path';
import { PrismaPg } from '@prisma/adapter-pg';
import { Client } from 'pg';
import { runSeed } from '../../src/database/seeds/run-seed';
import { PrismaClient } from '../../src/generated/prisma/client';
import { DEMO_PASSWORD, testDatabaseUrl } from './test-env';

/** Empty database -> every migration -> demo data, before each test run. */
export default async function globalSetup(): Promise<void> {
  const connectionString = testDatabaseUrl();

  const client = new Client({ connectionString });
  await client.connect();
  await client.query('DROP SCHEMA IF EXISTS public CASCADE');
  await client.query('CREATE SCHEMA public');
  await client.end();

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: join(__dirname, '../..'),
    env: process.env,
    stdio: ['ignore', 'ignore', 'inherit'],
  });

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await runSeed(prisma, DEMO_PASSWORD);
  } finally {
    await prisma.$disconnect();
  }
}
