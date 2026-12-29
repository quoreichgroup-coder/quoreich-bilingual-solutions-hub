import { IsEnum } from 'class-validator';
import { IsOmittable } from '../../common/is-omittable';
import { OrderStatus } from '@prisma/client';

export class UpdateOrderDto {
  @IsEnum(OrderStatus)
  @IsOmittable()
  status?: OrderStatus;
}
