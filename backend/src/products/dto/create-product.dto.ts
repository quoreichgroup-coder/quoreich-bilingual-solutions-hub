import { Transform, Type } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  MaxLength,
  Max,
  IsInt,
} from 'class-validator';

export class CreateProductDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  category?: string;

  @IsString()
  @IsOptional()
  @MaxLength(3000)
  description?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  @Max(99999999.99)
  price: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99999999)
  priceXof: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000000)
  stock: number;
}
