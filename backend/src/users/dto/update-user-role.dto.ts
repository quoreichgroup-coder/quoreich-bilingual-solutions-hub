import { Role } from '@prisma/client';
import { IsIn } from 'class-validator';

export class UpdateUserRoleDto {
  /** SUPER_ADMIN is never granted through the API. */
  @IsIn([Role.ADMIN, Role.CLIENT])
  role: Role;
}
