import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  turbopack: {
    // Pin the root to this directory so Turbopack doesn't walk up to the
    // monorepo root when it finds package-lock.json there.
    root: path.resolve(__dirname),
  },
  async headers() {
    return [
      {
        // For signed-in users, prefetched sign-in links redirect to the
        // homepage. If the browser stored that redirect, the Back button would
        // open the homepage with an internal "?_rsc=" in the address.
        source: '/',
        has: [{ type: 'header', key: 'rsc' }],
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
  experimental: {
    // Company proof documents can be up to 10 MB. Server actions accept 1 MB
    // and the proxy buffers 10 MB by default, so both get room for the file
    // plus the multipart overhead.
    serverActions: {
      bodySizeLimit: '11mb',
    },
    proxyClientMaxBodySize: '11mb',
  },
};

export default nextConfig;
