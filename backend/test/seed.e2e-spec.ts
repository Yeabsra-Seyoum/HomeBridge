import { PrismaPg } from '@prisma/adapter-pg';
import { runSeed } from '../src/database/seeds/run-seed';
import { seedId } from '../src/database/seeds/seed-data';
import { PrismaClient } from '../src/generated/prisma/client';

describe('Demo data', () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  afterAll(() => prisma.$disconnect());

  it('adds nothing and changes nothing when it runs again', async () => {
    const id = seedId('user:buyer12');
    const fullName = 'Changed by a user';
    const before = await prisma.user.update({
      where: { id },
      data: { fullName },
    });

    const counts = await runSeed(prisma, 'Another-password-1');

    expect(Object.values(counts).every((count) => count === 0)).toBe(true);
    expect(await prisma.user.findUnique({ where: { id } })).toEqual(before);
  });

  it('stops before adding anything if a demo email is already taken', async () => {
    const id = seedId('user:buyer12');
    const { email } = await prisma.user.findUniqueOrThrow({ where: { id } });
    await prisma.user.delete({ where: { id } });
    const other = await prisma.user.create({
      data: { email, fullName: 'Someone else', passwordHash: 'x' },
    });
    const users = await prisma.user.count();

    await expect(runSeed(prisma, 'Another-password-1')).rejects.toThrow(email);
    expect(await prisma.user.count()).toBe(users);

    // Missing rows come back once the email is free again
    await prisma.user.delete({ where: { id: other.id } });
    const counts = await runSeed(prisma, 'Demo-password-1');
    expect(counts).toMatchObject({ users: 1, preferences: 1, saves: 1 });
  });
});
