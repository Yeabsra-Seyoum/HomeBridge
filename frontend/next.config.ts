import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
