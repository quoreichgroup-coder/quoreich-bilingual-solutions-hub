import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { Throttle } from '@nestjs/throttler';
import { OrderMailerService } from './order-mailer.service';
import { OrdersService } from './orders.service';
import { UserThrottlerGuard } from './user-throttler.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { isAdmin, RolesGuard, Roles } from '../auth/roles.guard';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('orders')
@ApiCookieAuth('session')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly orderMailer: OrderMailerService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  async findAll(
    @Request() request: { user: { userId: number; role: string } },
  ) {
    return this.ordersService.findAll(
      request.user.userId,
      isAdmin(request.user.role),
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  async findOne(
    @Param('id', ParseIdPipe) id: number,
    @Request() request: { user: { userId: number; role: string } },
  ) {
    return this.ordersService.findOne(
      id,
      request.user.userId,
      isAdmin(request.user.role),
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async create(
    @Body() dto: CreateOrderDto,
    @Request() request: { user: { userId: number; email: string } },
  ) {
    const order = await this.ordersService.create(request.user.userId, dto);
    // Not awaited: the order is saved, and mail problems must not delay it.
    void this.orderMailer.notify(order, request.user.email, dto.language);
    return order;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async remove(@Param('id', ParseIdPipe) id: number) {
    return this.ordersService.remove(id);
  }
}
