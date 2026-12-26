import * as bcrypt from 'bcryptjs';
import type { PrismaClient } from '../../generated/prisma/client';
import { buildSeedData, SeedData } from './seed-data';

const BCRYPT_ROUNDS = 12;

export type SeedCounts = Record<keyof SeedData, number>;

/**
 * Adds the demonstration data. Rows that already exist are skipped, never
 * changed or deleted, and either everything is added or nothing is.
 */
export async function runSeed(
  prisma: PrismaClient,
  password: string,
): Promise<SeedCounts> {
  const data = buildSeedData();
  await assertNoConflicts(prisma, data);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const skipDuplicates = true;
  return prisma.$transaction(
    async (tx) => {
      const count = async (result: Promise<{ count: number }>) =>
        (await result).count;
      // Parents before the rows that point to them
      return {
        users: await count(
          tx.user.createMany({
            data: data.users.map((user) => ({ ...user, passwordHash })),
            skipDuplicates,
          }),
        ),
        companies: await count(
          tx.company.createMany({ data: data.companies, skipDuplicates }),
        ),
        agents: await count(
          tx.agent.createMany({ data: data.agents, skipDuplicates }),
        ),
        preferences: await count(
          tx.buyerPreference.createMany({
            data: data.preferences,
            skipDuplicates,
          }),
        ),
        listings: await count(
          tx.listing.createMany({ data: data.listings, skipDuplicates }),
        ),
        images: await count(
          tx.listingImage.createMany({ data: data.images, skipDuplicates }),
        ),
        saves: await count(
          tx.savedListing.createMany({ data: data.saves, skipDuplicates }),
        ),
        events: await count(
          tx.activityEvent.createMany({ data: data.events, skipDuplicates }),
        ),
        conversations: await count(
          tx.conversation.createMany({
            data: data.conversations,
            skipDuplicates,
          }),
        ),
        messages: await count(
          tx.message.createMany({ data: data.messages, skipDuplicates }),
        ),
        auditLogs: await count(
          tx.auditLog.createMany({ data: data.auditLogs, skipDuplicates }),
        ),
      };
    },
    { maxWait: 15_000, timeout: 60_000 },
  );
}

/**
 * Someone may have registered a demo email, registration number or chat by
 * hand. Skipping that row would break the rows that point to it, so stop with
 * a clear message instead.
 */
async function assertNoConflicts(
  prisma: PrismaClient,
  data: SeedData,
): Promise<void> {
  const [users, companies, conversations] = await Promise.all([
    prisma.user.findMany({
      where: {
        email: { in: data.users.map((user) => user.email) },
        id: { notIn: data.users.map((user) => user.id!) },
      },
      select: { email: true },
    }),
    prisma.company.findMany({
      where: {
        registrationNumber: {
          in: data.companies.map((company) => company.registrationNumber),
        },
        id: { notIn: data.companies.map((company) => company.id!) },
      },
      select: { registrationNumber: true },
    }),
    prisma.conversation.findMany({
      where: {
        id: { notIn: data.conversations.map((chat) => chat.id!) },
        OR: data.conversations.map(({ buyerId, agentId, listingId }) => ({
          buyerId,
          agentId,
          listingId,
        })),
      },
      select: { id: true },
    }),
  ]);

  const taken = [
    ...users.map((user) => user.email),
    ...companies.map((company) => company.registrationNumber),
    ...conversations.map((chat) => `conversation ${chat.id}`),
  ];
  if (taken.length > 0) {
    throw new Error(
      `Nothing was added. These already exist outside the demo data: ${taken.join(', ')}`,
    );
  }
}
