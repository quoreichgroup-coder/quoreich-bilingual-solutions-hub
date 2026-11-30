import { Type } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  MaxLength,
  Max,
  IsInt,
} from 'class-validator';

export class UpdateProductDto {
  @IsString()
  @IsOptional()
  @MaxLength(160)
  name?: string;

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
  @IsOptional()
  @Min(0.01)
  @Max(99999999.99)
  price?: number;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(1000000)
  stock?: number;
}
