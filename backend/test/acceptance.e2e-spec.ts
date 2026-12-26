import { io, Socket } from 'socket.io-client';
import { buildSeedData, seedId } from '../src/database/seeds/seed-data';
import { TestApp } from './support/test-app';

/**
 * The SRS rules, checked through the real API on the demo data.
 * AT-nn are the acceptance tests in SRS 3.8.4.
 */
const demo = buildSeedData();
const hidden = demo.listings.filter((listing) => listing.state !== 'APPROVED');
const publishedCount = demo.listings.length - hidden.length;

const newListing = {
  title: 'Two-bedroom test apartment',
  description: 'A listing that was created by the automated API tests.',
  propertyType: 'APARTMENT',
  city: 'Addis Ababa',
  subCity: 'Bole',
  areaOrAddress: 'Test Street 1',
  bedrooms: 2,
  bathrooms: 1,
  sizeM2: 80,
  totalPrice: 8_000_000,
  paymentTerms: '30% down payment, the rest over 24 months',
  finishingLevel: 'FULLY_FINISHED',
  images: ['https://images.example/test.jpg'],
};

describe('SRS acceptance rules', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.close());

  describe('role guards', () => {
    it.each([
      ['get', '/admin/companies', 'buyer1'],
      ['get', '/admin/listings', 'agent1'],
      ['get', '/admin/audit-logs', 'abay'],
      ['get', '/companies/me/agents', 'agent1'],
      ['get', '/listings/my/listings', 'buyer1'],
      ['get', '/listings/saved/all', 'agent1'],
    ] as const)('%s %s is refused for %s', async (method, path, name) => {
      await app.call(method, path).expect(401);
      await app.call(method, path, await app.as(name)).expect(403);
    });

    it('refuses a changed token', async () => {
      const token = await app.as('admin');
      await app.call('get', '/admin/companies', `${token}x`).expect(401);
    });
  });

  describe('verification (AT-01, AT-02)', () => {
    it('takes a new company, its agent and a listing to publication', async () => {
      const admin = await app.as('admin');
      const password = 'Test-password-1';
      const register = (role: string, body: object) =>
        app.call('post', `/auth/register/${role}`, null, body);

      // The proof document is required
      const company = {
        fullName: 'Test Owner',
        email: 'owner@new-company.example',
        password,
        phone: '+251000000900',
        legalName: 'New Test Company',
        registrationNumber: 'TEST-900',
        address: 'Bole, Addis Ababa',
      };
      await register('company', company).expect(400);
      const sent = app.call('post', '/auth/register/company');
      for (const [field, value] of Object.entries(company)) {
        sent.field(field, value);
      }
      const owner = (
        await sent
          .attach('proofDocument', Buffer.from('%PDF-1.4 test\n%%EOF'), {
            filename: 'proof.pdf',
            contentType: 'application/pdf',
          })
          .expect(201)
      ).body.data;
      const { body: mine } = await app
        .call('get', '/companies/me', owner.accessToken)
        .expect(200);
      const companyId = mine.data.id;

      // Not approved: not public, and agents can't join
      const agentForm = {
        fullName: 'Test Agent',
        email: 'agent@new-company.example',
        password,
        phone: '+251000000901',
        companyId,
      };
      await app.call('get', `/companies/${companyId}`).expect(404);
      await register('agent', agentForm).expect(400);

      await app
        .call('patch', `/admin/companies/${companyId}/verify`, admin, {
          state: 'APPROVED',
        })
        .expect(200);
      await app.call('get', `/companies/${companyId}`).expect(200);

      // The agent can work only after the company approves them
      const agent = (await register('agent', agentForm).expect(201)).body.data
        .accessToken;
      await app.call('post', '/listings', agent, newListing).expect(403);
      const roster = await app
        .call('get', '/companies/me/agents', owner.accessToken)
        .expect(200);
      await app
        .call(
          'patch',
          `/companies/me/agents/${roster.body.data.items[0].id}/status`,
          owner.accessToken,
          { status: 'APPROVED' },
        )
        .expect(200);

      const created = await app
        .call('post', '/listings', agent, newListing)
        .expect(201);
      const path = `/listings/${created.body.data.id}`;
      await app.call('get', path).expect(404);
      await app.call('post', `${path}/submit`, agent).expect(200);
      await app.call('get', path).expect(404);
      await app
        .call('patch', `/admin${path}/review`, admin, { state: 'APPROVED' })
        .expect(200);
      const shown = await app.call('get', path).expect(200);
      expect(shown.body.data.pricePerM2).toBe(100_000);

      // Archived again, so the other tests see only the demo listings
      await app.call('delete', path, agent).expect(200);
      await app.call('get', path).expect(404);
    });

    it.each(['agent.pending', 'agent.rejected'])(
      '%s cannot create listings or be contacted',
      async (name) => {
        await app
          .call('post', '/listings', await app.as(name), newListing)
          .expect(403);
        await app
          .call('post', '/chat/conversations', await app.as('buyer1'), {
            agentId: seedId(`agent:${name}`),
            listingId: seedId('listing:1'),
          })
          .expect(404);
      },
    );

    it('needs a reason to reject a company', async () => {
      await app
        .call(
          'patch',
          `/admin/companies/${seedId('company:awash')}/verify`,
          await app.as('admin'),
          { state: 'REJECTED' },
        )
        .expect(400);
    });
  });

  describe('published listings (AT-12, objective O1)', () => {
    it('shows visitors every published listing and nothing else', async () => {
      const first = await app.call('get', '/listings?limit=50').expect(200);
      expect(first.body.data.total).toBe(publishedCount);
      const ids = first.body.data.items.map((item: { id: string }) => item.id);
      expect(ids).toHaveLength(publishedCount);
      for (const listing of hidden) expect(ids).not.toContain(listing.id);
    });

    it('hides the others from direct links, buyers and other agents', async () => {
      for (const { id } of hidden) {
        await app.call('get', `/listings/${id}`).expect(404);
        await app
          .call('get', `/listings/${id}`, await app.as('buyer1'))
          .expect(404);
        // agent2 owns none of them
        await app
          .call('get', `/listings/${id}`, await app.as('agent2'))
          .expect(404);
      }
    });

    it('shows only approved companies', async () => {
      const { body } = await app.call('get', '/companies?limit=50').expect(200);
      const names = body.data.items.map(
        (item: { legalName: string }) => item.legalName,
      );
      expect(names).toEqual(expect.arrayContaining(['Abay Homes (Demo)']));
      for (const key of ['awash', 'simien', 'omo']) {
        await app
          .call('get', `/companies/${seedId(`company:${key}`)}`)
          .expect(404);
      }
    });
  });

  describe('required price details (AT-13)', () => {
    it.each(['totalPrice', 'sizeM2', 'paymentTerms'])(
      'refuses a listing without %s',
      async (field) => {
        await app
          .call('post', '/listings', await app.as('agent1'), {
            ...newListing,
            [field]: undefined,
          })
          .expect(400);
      },
    );
  });

  describe('comparison', () => {
    const ids = [1, 2, 3, 4, 5].map((number) => seedId(`listing:${number}`));

    it('compares four listings with their price per m²', async () => {
      const { text } = await app
        .call('post', '/comparison', null, { listingIds: ids.slice(0, 4) })
        .expect(200);
      expect(text).toContain('pricePerM2');
    });

    it('refuses a fifth listing', () =>
      app.call('post', '/comparison', null, { listingIds: ids }).expect(400));

    it('refuses a listing that is not published', () =>
      app
        .call('post', '/comparison', null, {
          listingIds: [ids[0], hidden[0].id],
        })
        .expect(404));
  });

  describe('search', () => {
    it('applies all filters together', async () => {
      const { body } = await app
        .call(
          'get',
          '/listings?limit=50&subCity=Bole&propertyType=APARTMENT&bedrooms=2&minSize=60&maxPrice=20000000',
        )
        .expect(200);
      expect(body.data.items.length).toBeGreaterThan(0);
      for (const item of body.data.items) {
        expect(item).toMatchObject({
          subCity: 'Bole',
          propertyType: 'APARTMENT',
        });
        expect(item.bedrooms).toBeGreaterThanOrEqual(2);
        expect(item.sizeM2).toBeGreaterThanOrEqual(60);
        expect(item.totalPrice).toBeLessThanOrEqual(20_000_000);
      }
    });

    it('sorts by price per m² across pages', async () => {
      const prices: number[] = [];
      for (const page of [1, 2, 3]) {
        const { body } = await app
          .call(
            'get',
            `/listings?limit=10&page=${page}&sortBy=pricePerM2&sortOrder=ASC`,
          )
          .expect(200);
        prices.push(
          ...body.data.items.map((i: { pricePerM2: number }) => i.pricePerM2),
        );
      }
      expect(prices).toHaveLength(30);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

    it('refuses a minimum above the maximum', () =>
      app.call('get', '/listings?minPrice=9&maxPrice=1').expect(400));
  });

  describe('recommendations (AT-09)', () => {
    it.each(demo.preferences.map((_, index) => `buyer${index + 1}`))(
      'gives %s at least five matching homes, best first',
      async (name) => {
        const { body } = await app
          .call('get', '/recommendations?limit=10', await app.as(name))
          .expect(200);
        const scores: number[] = body.data.items.map(
          (item: { score: number }) => item.score,
        );
        expect(scores.filter((score) => score > 0).length).toBeGreaterThan(4);
        expect(scores).toEqual([...scores].sort((a, b) => b - a));
        const ids = body.data.items.map((item: { id: string }) => item.id);
        for (const listing of hidden) expect(ids).not.toContain(listing.id);
      },
    );
  });

  describe('login lockout (NFR-SEC-007)', () => {
    it('locks the account after five wrong passwords', async () => {
      const email = 'lockout@tests.example';
      const password = 'Test-password-1';
      await app
        .call('post', '/auth/register/buyer', null, {
          fullName: 'Lockout Test',
          email,
          password,
        })
        .expect(201);
      const login = (value: string) =>
        app.call('post', '/auth/login', null, { email, password: value });
      for (let attempt = 0; attempt < 5; attempt++) {
        await login('wrong-password').expect(401);
      }
      await login(password).expect(429);
    });
  });

  describe('chat (AT-03)', () => {
    const sockets: Socket[] = [];
    const connect = async (name: string) => {
      const token = await app.as(name);
      const socket = io(`${app.origin}/chat`, {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
      });
      sockets.push(socket);
      await new Promise((resolve, reject) => {
        socket.once('ready', resolve);
        socket.once('exception', reject);
        socket.once('connect_error', reject);
      });
      return socket;
    };
    afterAll(() => sockets.forEach((socket) => socket.disconnect()));

    // Demo conversation 1 is between buyer1 and agent1
    const conversationId = seedId('conversation:1');

    it('delivers a message to the other side within 2 seconds', async () => {
      const buyer = await connect('buyer1');
      const agent = await connect('agent1');
      const body = 'Sent by the API tests';
      const received = new Promise<{ body: string }>((resolve) =>
        agent.once('newMessage', resolve),
      );
      const start = Date.now();
      buyer.emit('sendMessage', { conversationId, body });
      expect((await received).body).toBe(body);
      expect(Date.now() - start).toBeLessThan(2000);
    });

    it('refuses a socket without a valid token', async () => {
      const socket = io(`${app.origin}/chat`, {
        auth: { token: 'wrong' },
        transports: ['websocket'],
        reconnection: false,
      });
      sockets.push(socket);
      const error = await new Promise((resolve) =>
        socket.once('exception', resolve),
      );
      expect(error).toMatchObject({ statusCode: 401 });
    });

    it.each([
      ['https://homebridge.example', true],
      ['https://second.example', true],
      ['https://other.example', false],
    ])('a page on %s may connect: %s', async (origin, allowed) => {
      const token = await app.as('buyer1');
      // Without CORS in the way, like a browser's WebSocket
      const socket = io(`${app.origin}/chat`, {
        auth: { token },
        transports: ['websocket'],
        extraHeaders: { origin },
        reconnection: false,
      });
      sockets.push(socket);
      const connected = await new Promise((resolve) => {
        socket.once('ready', () => resolve(true));
        socket.once('connect_error', () => resolve(false));
      });
      expect(connected).toBe(allowed);
    });

    it('is closed to everyone outside the conversation', async () => {
      const path = `/chat/conversations/${conversationId}/messages`;
      for (const name of ['buyer2', 'agent2', 'admin']) {
        const token = await app.as(name);
        await app.call('get', path, token).expect(404);
        await app.call('post', path, token, { body: 'Hello' }).expect(404);
      }
    });
  });
});
