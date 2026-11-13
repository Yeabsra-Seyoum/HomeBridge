import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import { ActiveUserData } from '../interfaces';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user }: { user: ActiveUserData } = context
      .switchToHttp()
      .getRequest();

    if (!user || !user.role) {
      return false;
    }

    // SYSTEM_ADMIN has access to all protected endpoints
    if (user.role === Role.SYSTEM_ADMIN) {
      return true;
    }

    return requiredRoles.includes(user.role);
  }
}
