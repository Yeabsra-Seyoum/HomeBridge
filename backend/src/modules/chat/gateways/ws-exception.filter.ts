import { ArgumentsHost, Catch, HttpException } from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

/**
 * Global HTTP filters don't run for gateways, so this turns exceptions
 * thrown by socket handlers (including validation errors and the service's
 * NotFound/BadRequest errors) into an `exception` event for the client:
 *
 *   { status: 'error', statusCode: 404, message: 'Conversation not found' }
 */
@Catch()
export class WsExceptionFilter extends BaseWsExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : ((response as { message?: string | string[] }).message ??
            exception.message);

      client.emit('exception', {
        status: 'error',
        statusCode: exception.getStatus(),
        message,
      });
      return;
    }

    if (exception instanceof WsException) {
      client.emit('exception', {
        status: 'error',
        statusCode: 400,
        message: exception.message,
      });
      return;
    }

    super.catch(exception, host);
  }
}
