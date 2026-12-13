import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      // Public routes still read a valid token when one is sent, so a
      // handler can tailor the response (e.g. owners can see their drafts).
      // A missing or invalid token just means an anonymous request.
      const request = context.switchToHttp().getRequest();
      if (request?.headers?.authorization) {
        try {
          await super.canActivate(context);
        } catch {
          request.user = undefined;
        }
      }
      return true;
    }

    return super.canActivate(context) as Promise<boolean>;
  }
}
