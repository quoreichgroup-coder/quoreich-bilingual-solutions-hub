import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Currency } from '@prisma/client';
import { IsOmittable } from '../../common/is-omittable';
import { MAX_ID } from '../../common/parse-id.pipe';

export const MAX_UNITS_PER_PRODUCT = 20;

class OrderItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  productId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_UNITS_PER_PRODUCT)
  quantity: number;
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  /** Defaults to USD, the only currency before CFA prices existed. */
  @IsOmittable()
  @IsEnum(Currency)
  currency?: Currency;

  /** Language of the confirmation email; French by default. */
  @IsOmittable()
  @IsIn(['fr', 'en'])
  language?: 'fr' | 'en';

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  shippingName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(250)
  address: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  city: string;

  /** Rarely used in Burkina Faso. */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;
}
