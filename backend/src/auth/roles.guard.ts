import {
  Injectable,
  CanActivate,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';

/** A super administrator can do everything an administrator can. */
export const isAdmin = (role: string) =>
  role === 'ADMIN' || role === 'SUPER_ADMIN';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true; // no role restriction
    }
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    return Boolean(
      user &&
      (requiredRoles.includes(user.role) ||
        (requiredRoles.includes('ADMIN') && isAdmin(user.role))),
    );
  }
}
