import 'dotenv/config';

export const DEMO_PASSWORD = 'Demo-password-1';

/**
 * The API tests erase their database first, so they only accept a local one
 * whose name ends in _test. They never fall back to DATABASE_URL.
 */
export function testDatabaseUrl(): string {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) {
    throw new Error(
      'Set E2E_DATABASE_URL to an empty local database whose name ends in _test',
    );
  }
  const { hostname, pathname } = new URL(url);
  if (
    !['localhost', '127.0.0.1'].includes(hostname) ||
    !pathname.endsWith('_test')
  ) {
    throw new Error(
      'E2E_DATABASE_URL must be on localhost and its name must end in _test, because the tests erase it',
    );
  }
  return url;
}

// Set before the app is loaded; values that are already set win over .env.
// Files and signing keys are replaced too, so no real service is ever used.
Object.assign(process.env, {
  DATABASE_URL: testDatabaseUrl(),
  DIRECT_URL: testDatabaseUrl(),
  CORS_ORIGIN: 'https://homebridge.example, https://second.example/',
  JWT_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
  MINIO_ACCESS_KEY: '',
  MINIO_SECRET_KEY: '',
  CLOUDINARY_CLOUD_NAME: '',
  CLOUDINARY_API_KEY: '',
  CLOUDINARY_API_SECRET: '',
});
