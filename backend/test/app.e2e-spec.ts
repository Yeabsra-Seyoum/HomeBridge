import { TestApp } from './support/test-app';

describe('API', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.close());

  it('answers on the root route', () => app.call('get', '').expect(200));

  it('reports that it is healthy', () =>
    app.call('get', '/health').expect(200));
});
