import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateListingDto } from '../../modules/listings/dto';
import { buildSeedData, DEMO_EMAIL_DOMAIN } from './seed-data';

const data = buildSeedData(new Date('2026-12-26T09:00:00Z'));
const statesOf = (rows: { verificationState?: string }[]) =>
  new Set(rows.map((row) => row.verificationState));
const published = data.listings.filter((row) => row.state === 'APPROVED');

describe('demo data', () => {
  it('has an account for every role (OR-001)', () => {
    expect(new Set(data.users.map((user) => user.role))).toEqual(
      new Set(['ADMIN', 'COMPANY', 'AGENT', 'BUYER']),
    );
  });

  it('has companies and agents in every state (OR-002)', () => {
    const all = new Set(['PENDING', 'APPROVED', 'REJECTED']);
    expect(statesOf(data.companies)).toEqual(all);
    expect(statesOf(data.agents)).toEqual(all);
  });

  it('has 40+ published listings in 5+ areas (OR-003)', () => {
    expect(published.length).toBeGreaterThanOrEqual(40);
    expect(
      new Set(published.map((row) => row.subCity)).size,
    ).toBeGreaterThanOrEqual(5);
  });

  it('has 10+ buyers with different preferences and some chats (OR-004)', () => {
    const wishes = data.preferences.map((row) =>
      JSON.stringify({ ...row, id: null, buyerId: null }),
    );
    expect(new Set(wishes).size).toBe(wishes.length);
    expect(wishes.length).toBeGreaterThanOrEqual(10);
    expect(data.conversations.length).toBeGreaterThanOrEqual(3);
  });

  it('only has listings that the API itself would accept', () => {
    for (const row of data.listings) {
      const { title, description, propertyType, city, subCity } = row;
      const dto = plainToInstance(CreateListingDto, {
        title,
        description,
        propertyType,
        city,
        subCity,
        areaOrAddress: row.areaOrAddress,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        sizeM2: row.sizeM2,
        totalPrice: row.totalPrice,
        paymentTerms: row.paymentTerms,
        finishingLevel: row.finishingLevel,
        images: data.images
          .filter((image) => image.listingId === row.id)
          .map((image) => image.fileRef),
      });
      expect(validateSync(dto)).toEqual([]);
      expect(dto.images!.length).toBeGreaterThan(0);
    }
  });

  it('publishes only for approved agents of approved companies', () => {
    for (const { agentId, companyId } of data.listings) {
      const agent = data.agents.find((row) => row.id === agentId)!;
      const company = data.companies.find((row) => row.id === companyId)!;
      expect(agent.companyId).toBe(companyId);
      expect(agent.verificationState).toBe('APPROVED');
      expect(company.verificationState).toBe('APPROVED');
    }
  });

  it('uses no real contact details and gives stable, unique ids', () => {
    for (const user of data.users) {
      expect(user.email.endsWith(`@${DEMO_EMAIL_DOMAIN}`)).toBe(true);
      expect(user.phone).toMatch(/^\+2510/);
    }
    const ids = Object.values(data).flatMap((rows: { id?: string }[]) =>
      rows.map((row) => row.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
    const again = buildSeedData().listings.map((row) => row.id);
    expect(again).toEqual(data.listings.map((row) => row.id));
  });
});
