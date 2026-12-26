import { createHash } from 'crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  ActivityEventType,
  FinishingLevel,
  ListingState,
  PropertyType,
  Role,
  VerificationState,
} from '../../generated/prisma/enums';

/**
 * Demonstration data (SRS OR-001 to OR-004). Every person and company here is
 * made up (NFR-SEC-010): emails use the reserved .example domain and phone
 * numbers can't exist.
 *
 * Relevance ratings are left out on purpose. They measure how good the
 * recommendations are (FR-029), so they must come from real test users.
 */

export const DEMO_EMAIL_DOMAIN = 'homebridge.example';

export interface SeedData {
  users: Omit<Prisma.UserCreateManyInput, 'passwordHash'>[];
  companies: Prisma.CompanyCreateManyInput[];
  agents: Prisma.AgentCreateManyInput[];
  preferences: Prisma.BuyerPreferenceCreateManyInput[];
  listings: Prisma.ListingCreateManyInput[];
  images: Prisma.ListingImageCreateManyInput[];
  saves: Prisma.SavedListingCreateManyInput[];
  events: Prisma.ActivityEventCreateManyInput[];
  conversations: Prisma.ConversationCreateManyInput[];
  messages: Prisma.MessageCreateManyInput[];
  auditLogs: Prisma.AuditLogCreateManyInput[];
}

/** The same key always gives the same UUID, so a second run adds nothing. */
export function seedId(key: string): string {
  const hex = createHash('sha256')
    .update(`homebridge-demo:${key}`)
    .digest('hex');
  const variant = '89ab'[parseInt(hex[16], 16) % 4];
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

const email = (name: string) => `${name}@${DEMO_EMAIL_DOMAIN}`;

const COMPANIES = [
  { key: 'abay', name: 'Abay Homes', contact: 'Hanna Demo', area: 'Bole' },
  { key: 'entoto', name: 'Entoto Realty', contact: 'Dawit Demo', area: 'Yeka' },
  { key: 'tana', name: 'Tana Properties', contact: 'Sara Demo', area: 'CMC' },
  {
    key: 'awash',
    name: 'Awash Living',
    contact: 'Yonas Demo',
    area: 'Ayat',
    state: VerificationState.PENDING,
  },
  {
    key: 'simien',
    name: 'Simien Estates',
    contact: 'Marta Demo',
    area: 'Summit',
    state: VerificationState.PENDING,
  },
  {
    key: 'omo',
    name: 'Omo Housing',
    contact: 'Bereket Demo',
    area: 'Sarbet',
    state: VerificationState.REJECTED,
    reason: 'The registration number does not match the proof document.',
  },
];

// Agents can only join an approved company, so all of these belong to one
const AGENTS = [
  { key: 'agent1', name: 'Selam Demo', company: 'abay' },
  { key: 'agent2', name: 'Abel Demo', company: 'abay' },
  { key: 'agent3', name: 'Ruth Demo', company: 'entoto' },
  { key: 'agent4', name: 'Samuel Demo', company: 'entoto' },
  { key: 'agent5', name: 'Liya Demo', company: 'tana' },
  { key: 'agent6', name: 'Henok Demo', company: 'tana' },
  {
    key: 'agent.pending',
    name: 'Kidus Demo',
    company: 'abay',
    state: VerificationState.PENDING,
  },
  {
    key: 'agent.pending2',
    name: 'Eden Demo',
    company: 'tana',
    state: VerificationState.PENDING,
  },
  {
    key: 'agent.rejected',
    name: 'Natan Demo',
    company: 'entoto',
    state: VerificationState.REJECTED,
    reason: 'This person does not work for our company.',
  },
];

/** Each area with a typical price per m² (ETB). */
const AREAS = [
  { name: 'Bole', price: 118_000 },
  { name: 'Kazanchis', price: 108_000 },
  { name: 'Gerji', price: 92_000 },
  { name: 'Sarbet', price: 101_000 },
  { name: 'CMC', price: 86_000 },
  { name: 'Yeka', price: 79_000 },
  { name: 'Summit', price: 72_000 },
  { name: 'Ayat', price: 66_000 },
];

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;

const EXTERIORS = [
  '1600585154340-be6161a56a0c',
  '1580587771525-78b9dba3b914',
  '1545324418-cc1a3fa10c00',
];
const INTERIORS = [
  '1600210492486-724fe5c67fb0',
  '1600566753086-00f18fb6b3ea',
  '1600607687939-ce8a6c25118c',
  '1600573472550-8090b5e0745e',
  '1600566753190-17f0baa2a6c3',
  '1600607687920-4e2a09cf159d',
  '1502672260266-1c1ef2d93688',
  '1522708323590-d24dbb6b0267',
  '1493809842364-78817add7ffb',
  '1484154218962-a197022b5858',
  '1574362848149-11496d93a7c7',
];

/** One template per listing in an area: 8 areas x 6 = 48 published homes. */
const HOMES: {
  type: PropertyType;
  noun: string;
  bedrooms: number;
  bathrooms: number;
  size: number;
  factor: number;
}[] = [
  {
    type: PropertyType.APARTMENT,
    noun: 'apartment',
    bedrooms: 2,
    bathrooms: 1,
    size: 86,
    factor: 1,
  },
  {
    type: PropertyType.CONDOMINIUM,
    noun: 'condominium',
    bedrooms: 1,
    bathrooms: 1,
    size: 54,
    factor: 0.82,
  },
  {
    type: PropertyType.VILLA,
    noun: 'villa',
    bedrooms: 4,
    bathrooms: 3,
    size: 265,
    factor: 1.18,
  },
  {
    type: PropertyType.APARTMENT,
    noun: 'family apartment',
    bedrooms: 3,
    bathrooms: 2,
    size: 128,
    factor: 1.04,
  },
  {
    type: PropertyType.TOWNHOUSE,
    noun: 'townhouse',
    bedrooms: 3,
    bathrooms: 3,
    size: 176,
    factor: 1.08,
  },
  {
    type: PropertyType.PENTHOUSE,
    noun: 'penthouse',
    bedrooms: 3,
    bathrooms: 3,
    size: 210,
    factor: 1.35,
  },
];
/** Every other area has a commercial unit instead of the penthouse. */
const SHOP = {
  type: PropertyType.COMMERCIAL,
  noun: 'commercial unit',
  bedrooms: 0,
  bathrooms: 1,
  size: 95,
  factor: 1.25,
};

const FINISHING = [
  { level: FinishingLevel.FULLY_FINISHED, label: 'Fully finished', factor: 1 },
  { level: FinishingLevel.SEMI_FINISHED, label: 'Semi-finished', factor: 0.85 },
  { level: FinishingLevel.LUXURY, label: 'Luxury', factor: 1.3 },
  { level: FinishingLevel.RAW, label: 'Unfinished', factor: 0.7 },
];

const TERMS = [
  '30% down payment, the rest over 24 months',
  '20% down payment, the rest over 36 monthly payments',
  'Full payment on transfer of title',
  '40% down payment, 30% after 6 months, 30% on handover',
  '50% down payment, bank loan accepted for the rest',
];

/** Listings that must never be visible to buyers (objective O1). */
const UNPUBLISHED: { state: ListingState; agent: string; reason?: string }[] = [
  { state: ListingState.DRAFT, agent: 'agent1' },
  { state: ListingState.DRAFT, agent: 'agent3' },
  { state: ListingState.DRAFT, agent: 'agent5' },
  { state: ListingState.PENDING_REVIEW, agent: 'agent1' },
  { state: ListingState.PENDING_REVIEW, agent: 'agent4' },
  { state: ListingState.PENDING_REVIEW, agent: 'agent6' },
  {
    state: ListingState.REJECTED,
    agent: 'agent1',
    reason: 'The photos do not show the home. Please add clear photos.',
  },
  {
    state: ListingState.REJECTED,
    agent: 'agent3',
    reason:
      'The payment terms are not clear. Please say when each part is due.',
  },
];

const { APARTMENT, CONDOMINIUM, VILLA, TOWNHOUSE, PENTHOUSE, COMMERCIAL } =
  PropertyType;

const M = 1_000_000;
/** budget and size are [min, max]; null means "no preference". */
const BUYERS: {
  name: string;
  budget: [number | null, number | null];
  areas: string[];
  types: PropertyType[];
  bedrooms: number | null;
  size: [number | null, number | null];
}[] = [
  {
    name: 'Mekdes Demo',
    budget: [5 * M, 12 * M],
    areas: ['Bole', 'Kazanchis'],
    types: [APARTMENT],
    bedrooms: 2,
    size: [70, 120],
  },
  {
    name: 'Robel Demo',
    budget: [null, 5 * M],
    areas: ['Ayat', 'Summit'],
    types: [CONDOMINIUM],
    bedrooms: 1,
    size: [40, 70],
  },
  {
    name: 'Tigist Demo',
    budget: [20 * M, 45 * M],
    areas: ['Gerji', 'Bole'],
    types: [VILLA],
    bedrooms: 4,
    size: [200, null],
  },
  {
    name: 'Nahom Demo',
    budget: [8 * M, 16 * M],
    areas: ['CMC'],
    types: [APARTMENT, TOWNHOUSE],
    bedrooms: 3,
    size: [110, 190],
  },
  {
    name: 'Bethel Demo',
    budget: [null, 9 * M],
    areas: ['Sarbet'],
    types: [APARTMENT, CONDOMINIUM],
    bedrooms: 2,
    size: [50, 100],
  },
  {
    name: 'Elias Demo',
    budget: [25 * M, null],
    areas: ['Kazanchis', 'Sarbet'],
    types: [PENTHOUSE],
    bedrooms: 3,
    size: [180, null],
  },
  {
    name: 'Feven Demo',
    budget: [6 * M, 20 * M],
    areas: ['Bole', 'CMC', 'Yeka'],
    types: [COMMERCIAL],
    bedrooms: null,
    size: [60, 150],
  },
  {
    name: 'Amanuel Demo',
    budget: [10 * M, 18 * M],
    areas: ['Yeka'],
    types: [TOWNHOUSE],
    bedrooms: 3,
    size: [150, 200],
  },
  {
    name: 'Rahel Demo',
    budget: [null, 7 * M],
    areas: ['Ayat', 'CMC', 'Yeka'],
    types: [],
    bedrooms: 2,
    size: [null, null],
  },
  {
    name: 'Biruk Demo',
    budget: [12 * M, 26 * M],
    areas: ['Summit', 'Ayat'],
    types: [VILLA, TOWNHOUSE],
    bedrooms: 4,
    size: [170, 300],
  },
  {
    name: 'Hiwot Demo',
    budget: [null, null],
    areas: ['Kazanchis'],
    types: [APARTMENT],
    bedrooms: 3,
    size: [100, 150],
  },
  {
    name: 'Yared Demo',
    budget: [15 * M, 35 * M],
    areas: ['Gerji', 'Sarbet', 'Bole'],
    types: [APARTMENT, PENTHOUSE],
    bedrooms: 3,
    size: [120, 230],
  },
];

/** [sender, text]; the last `unread` messages are not read yet. */
const CHATS: {
  buyer: number;
  listing: number;
  unread: number;
  lines: ['buyer' | 'agent', string][];
}[] = [
  {
    buyer: 1,
    listing: 1,
    unread: 1,
    lines: [
      ['buyer', 'Hello, is this apartment still available?'],
      ['agent', 'Hello! Yes, it is. Would you like to visit it?'],
      ['buyer', 'Yes please. Is Saturday morning possible?'],
      ['agent', 'Saturday at 10:00 works. I will meet you at the entrance.'],
    ],
  },
  {
    buyer: 3,
    listing: 3,
    unread: 0,
    lines: [
      ['buyer', 'Can the down payment for the villa be lower?'],
      ['agent', 'I will ask the company and tell you tomorrow.'],
      ['buyer', 'Thank you, I will wait for your answer.'],
    ],
  },
  {
    buyer: 4,
    listing: 28,
    unread: 1,
    lines: [
      ['buyer', 'Is there parking included with this home?'],
      ['agent', 'Yes, there is one parking place for each home.'],
      ['buyer', 'Great. Which floor is it on?'],
    ],
  },
  {
    buyer: 5,
    listing: 19,
    unread: 2,
    lines: [
      ['buyer', 'Hello, could you send more photos of the kitchen?'],
      ['buyer', 'I would also like to know when I can move in.'],
    ],
  },
];

const DAY = 24 * 60 * 60 * 1000;

export function buildSeedData(now = new Date()): SeedData {
  const daysAgo = (days: number, minutes = 0) =>
    new Date(now.getTime() - days * DAY + minutes * 60_000);
  let phones = 0;
  // +251 0... is not a valid Ethiopian number, so nobody can be called
  const phone = () => `+2510000000${String(++phones).padStart(2, '0')}`;

  const adminId = seedId('user:admin');
  const data: SeedData = {
    users: [],
    companies: [],
    agents: [],
    preferences: [],
    listings: [],
    images: [],
    saves: [],
    events: [],
    conversations: [],
    messages: [],
    auditLogs: [],
  };

  const addUser = (key: string, fullName: string, role: Role) => {
    const id = seedId(`user:${key}`);
    data.users.push({
      id,
      email: email(key),
      fullName,
      phone: phone(),
      role,
      createdAt: daysAgo(60),
    });
    return id;
  };
  const addDecision = (
    entityType: 'Company' | 'Agent' | 'Listing',
    entityId: string,
    newStatus: string,
    actorId: string,
    occurredAt: Date,
    reason: string | null,
  ) => {
    const prefix = {
      Company: 'COMPANY',
      Agent: 'AGENT',
      Listing: 'LISTING',
    }[entityType];
    data.auditLogs.push({
      id: seedId(`audit:${entityId}`),
      entityType,
      entityId,
      action: `${prefix}_${newStatus}`,
      previousStatus: entityType === 'Listing' ? 'PENDING_REVIEW' : 'PENDING',
      newStatus,
      actorId,
      occurredAt,
      reason,
    });
  };

  addUser('admin', 'Admin Demo', Role.ADMIN);

  COMPANIES.forEach((company, index) => {
    const state = company.state ?? VerificationState.APPROVED;
    const decided = state !== VerificationState.PENDING;
    const id = seedId(`company:${company.key}`);
    const reason = company.reason ?? null;
    const userId = addUser(company.key, company.contact, Role.COMPANY);
    data.companies.push({
      id,
      userId,
      legalName: `${company.name} (Demo)`,
      registrationNumber: `DEMO-${1001 + index}`,
      address: `${company.area}, Addis Ababa`,
      contactEmail: email(company.key),
      contactPhone: phone(),
      proofDocumentRef: 'demo-company-without-document',
      verificationState: state,
      decisionReason: reason,
      decidedBy: decided ? adminId : null,
      decidedAt: decided ? daysAgo(55) : null,
      createdAt: daysAgo(decided ? 60 : 2),
    });
    if (decided) {
      addDecision('Company', id, state, adminId, daysAgo(55), reason);
    }
  });

  const agentByKey = new Map<
    string,
    { id: string; companyId: string; userId: string }
  >();
  for (const agent of AGENTS) {
    const state = agent.state ?? VerificationState.APPROVED;
    const decided = state !== VerificationState.PENDING;
    const id = seedId(`agent:${agent.key}`);
    const companyId = seedId(`company:${agent.company}`);
    const reason = agent.reason ?? null;
    const userId = addUser(agent.key, agent.name, Role.AGENT);
    data.agents.push({
      id,
      userId,
      companyId,
      verificationState: state,
      decisionReason: reason,
      decidedAt: decided ? daysAgo(50) : null,
      createdAt: daysAgo(decided ? 52 : 1),
    });
    agentByKey.set(agent.key, { id, companyId, userId });
    if (decided) {
      const decider = seedId(`user:${agent.company}`);
      addDecision('Agent', id, state, decider, daysAgo(50), reason);
    }
  }

  const addListing = (
    index: number,
    agentKey: string,
    state: ListingState,
    rejectionReason: string | null,
  ) => {
    const number = index + 1;
    const area = AREAS[Math.floor(index / HOMES.length) % AREAS.length];
    const areaIndex = AREAS.indexOf(area);
    const slot = index % HOMES.length;
    const home = slot === 5 && areaIndex % 2 === 0 ? SHOP : HOMES[slot];
    const finishing = FINISHING[(index + areaIndex) % FINISHING.length];
    const size = home.size + areaIndex * 3;
    const price =
      Math.round(
        (size * area.price * home.factor * finishing.factor) / 50_000,
      ) * 50_000;
    const agent = agentByKey.get(agentKey)!;
    const id = seedId(`listing:${number}`);
    const reviewed =
      state === ListingState.APPROVED || state === ListingState.REJECTED;
    const reviewedAt = daysAgo(1 + (index % 40));
    const rooms = home.bedrooms > 0 ? `${home.bedrooms}-bedroom ` : '';
    const title = `${finishing.label} ${rooms}${home.noun} in ${area.name}`;

    data.listings.push({
      id,
      companyId: agent.companyId,
      agentId: agent.id,
      title,
      description:
        `${title}, Addis Ababa. It has ${size} m² of space` +
        (home.bedrooms > 0
          ? `, ${home.bedrooms} bedroom${home.bedrooms > 1 ? 's' : ''}`
          : '') +
        ` and ${home.bathrooms} bathroom${home.bathrooms > 1 ? 's' : ''}. ` +
        'This is a demonstration listing: the home does not exist and the photos are stock photos.',
      propertyType: home.type,
      city: 'Addis Ababa',
      subCity: area.name,
      areaOrAddress: `Demo Street ${number}, ${area.name}`,
      bedrooms: home.bedrooms,
      bathrooms: home.bathrooms,
      sizeM2: size,
      totalPrice: price,
      currency: 'ETB',
      paymentTerms: TERMS[index % TERMS.length],
      finishingLevel: finishing.level,
      state,
      rejectionReason,
      reviewedBy: reviewed ? adminId : null,
      reviewedAt: reviewed ? reviewedAt : null,
      createdAt: new Date(reviewedAt.getTime() - DAY),
    });

    const outside = EXTERIORS[index % EXTERIORS.length];
    const inside = [0, 1, 2].map(
      (step) => INTERIORS[(index + step * 4) % INTERIORS.length],
    );
    const isHouse = home.type === VILLA || home.type === TOWNHOUSE;
    const gallery = isHouse ? [outside, ...inside] : [...inside, outside];
    gallery.forEach((photoId, position) =>
      data.images.push({
        id: seedId(`image:${number}:${position}`),
        listingId: id,
        fileRef: photo(photoId),
        position,
      }),
    );

    if (reviewed) {
      addDecision('Listing', id, state, adminId, reviewedAt, rejectionReason);
    }
  };

  const published = AREAS.length * HOMES.length;
  for (let index = 0; index < published; index++) {
    addListing(index, `agent${(index % 6) + 1}`, ListingState.APPROVED, null);
  }
  UNPUBLISHED.forEach(({ state, agent, reason }, offset) =>
    addListing(published + offset * 7, agent, state, reason ?? null),
  );

  BUYERS.forEach((buyer, index) => {
    const number = index + 1;
    const buyerId = addUser(`buyer${number}`, buyer.name, Role.BUYER);
    data.preferences.push({
      id: seedId(`preference:${number}`),
      buyerId,
      budgetMin: buyer.budget[0],
      budgetMax: buyer.budget[1],
      locations: buyer.areas,
      propertyTypes: buyer.types,
      bedrooms: buyer.bedrooms,
      sizeMin: buyer.size[0],
      sizeMax: buyer.size[1],
    });

    // Each buyer viewed three homes in a preferred area and saved the first
    const inAreas = data.listings.filter(
      (listing) =>
        listing.state === ListingState.APPROVED &&
        buyer.areas.includes(listing.subCity),
    );
    const viewed = [0, 1, 2].map(
      (step) => inAreas[(index + step) % inAreas.length],
    );
    viewed.forEach((listing, step) =>
      data.events.push({
        id: seedId(`view:${number}:${step}`),
        buyerId,
        listingId: listing.id!,
        eventType: ActivityEventType.VIEW,
        occurredAt: daysAgo(1, step * 5),
      }),
    );
    data.saves.push({
      id: seedId(`save:${number}`),
      buyerId,
      listingId: viewed[0].id!,
      savedAt: daysAgo(1, 2),
    });
    data.events.push({
      id: seedId(`save-event:${number}`),
      buyerId,
      listingId: viewed[0].id!,
      eventType: ActivityEventType.SAVE,
      occurredAt: daysAgo(1, 2),
    });
  });

  CHATS.forEach((chat, index) => {
    const id = seedId(`conversation:${index + 1}`);
    const buyerId = seedId(`user:buyer${chat.buyer}`);
    const listing = data.listings[chat.listing - 1];
    const agent = data.agents.find((item) => item.id === listing.agentId)!;
    const sentAt = (line: number) => daysAgo(index + 1, line * 7);

    data.conversations.push({
      id,
      buyerId,
      agentId: listing.agentId,
      listingId: listing.id,
      createdAt: sentAt(0),
      updatedAt: sentAt(chat.lines.length - 1),
    });
    chat.lines.forEach(([sender, body], line) =>
      data.messages.push({
        id: seedId(`message:${index + 1}:${line}`),
        conversationId: id,
        senderId: sender === 'buyer' ? buyerId : agent.userId,
        body,
        sentAt: sentAt(line),
        isRead: line < chat.lines.length - chat.unread,
      }),
    );
  });

  return data;
}
