import { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { IncomingMessage } from 'http';
import type { ServerOptions } from 'socket.io';

/**
 * Accepts chat connections only from the HomeBridge website (CORS_ORIGIN).
 * Browsers don't apply CORS to WebSockets, so the address is also checked on
 * the server. Clients that aren't browsers send no Origin; like everyone else
 * they still need a valid token.
 */
export class ChatIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly allowedOrigins: string[],
  ) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.allowedOrigins },
      allowRequest: (
        request: IncomingMessage,
        decide: (error: string | null, allowed: boolean) => void,
      ) => {
        const { origin } = request.headers;
        decide(null, !origin || this.allowedOrigins.includes(origin));
      },
    });
  }
}
