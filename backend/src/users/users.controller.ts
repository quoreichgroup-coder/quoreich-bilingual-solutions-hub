import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ListUsersDto } from './dto/list-users.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UsersService, type Actor } from './users.service';

@ApiTags('admin users')
@ApiCookieAuth('session')
@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query() query: ListUsersDto) {
    return this.usersService.findAll(query);
  }

  @Patch(':id/role')
  updateRole(
    @Param('id', ParseIdPipe) id: number,
    @Req() request: { user: Actor },
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.usersService.updateRole(id, request.user, dto.role);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIdPipe) id: number,
    @Req() request: { user: Actor },
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateStatus(id, request.user, dto.active);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIdPipe) id: number,
    @Req() request: { user: Actor },
  ) {
    return this.usersService.remove(id, request.user);
  }
}
