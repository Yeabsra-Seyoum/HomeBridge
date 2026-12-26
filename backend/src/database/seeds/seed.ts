import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { runSeed } from './run-seed';
import { DEMO_EMAIL_DOMAIN } from './seed-data';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'postgres'];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not set. Copy .env.example to .env first.',
    );
  }
  const password = process.env.SEED_PASSWORD ?? '';
  if (password.length < 8) {
    throw new Error(
      'Set SEED_PASSWORD in .env (at least 8 characters). All demo accounts use it.',
    );
  }

  const { hostname, pathname } = new URL(connectionString);
  const target = `database "${pathname.slice(1)}" on ${hostname}`;
  if (!LOCAL_HOSTS.includes(hostname) && !process.argv.includes('--remote')) {
    throw new Error(
      `This would add demo data to ${target}, which other people may use. ` +
        'If that is what you want, run: npm run seed -- --remote',
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    console.log(`Adding demo data to ${target}...`);
    const counts = await runSeed(prisma, password);
    console.table(counts);
    if (counts.users === 0) {
      console.log(
        'The demo accounts were already there and keep their password.',
      );
    }
    console.log(`Log in as admin@${DEMO_EMAIL_DOMAIN} with SEED_PASSWORD.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: Error) => {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
});
