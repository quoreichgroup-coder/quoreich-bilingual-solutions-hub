import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TrainingFormat, TrainingLevel } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOmittable } from '../../common/is-omittable';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
};

const trimStringArray = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value
        .map((item) => (typeof item === 'string' ? item.trim() : item))
        .filter((item) => item !== '')
    : value;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateTrainingDto {
  @ApiProperty({ example: 'maintenance-industrielle-eam' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(SLUG_REGEX, {
    message: 'slug must use lowercase letters, numbers, and single hyphens',
  })
  slug!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  titleFr!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  titleEn!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  summaryFr!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  summaryEn!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  audienceFr!: string;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  audienceEn!: string;

  @ApiProperty({ type: [String] })
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  objectivesFr!: string[];

  @ApiProperty({ type: [String] })
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  objectivesEn!: string[];

  @ApiProperty({ type: [String] })
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  syllabusFr!: string[];

  @ApiProperty({ type: [String] })
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  syllabusEn!: string[];

  @ApiProperty({ example: '3 jours (21h)' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  durationFr!: string;

  @ApiProperty({ example: '3 days (21h)' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  durationEn!: string;

  @ApiProperty({ example: 'EAM & Maintenance' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category!: string;

  @ApiPropertyOptional({ enum: TrainingLevel })
  @IsOmittable()
  @IsEnum(TrainingLevel)
  level?: TrainingLevel;

  @ApiPropertyOptional({ enum: TrainingFormat })
  @IsOmittable()
  @IsEnum(TrainingFormat)
  format?: TrainingFormat;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(100)
  priceLabel?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  nextSession?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiPropertyOptional()
  @IsOmittable()
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional()
  @IsOmittable()
  @IsBoolean()
  published?: boolean;
}

export class UpdateTrainingDto {
  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(SLUG_REGEX, {
    message: 'slug must use lowercase letters, numbers, and single hyphens',
  })
  slug?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  titleFr?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  titleEn?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  summaryFr?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  summaryEn?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  audienceFr?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  audienceEn?: string;

  @IsOmittable()
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  objectivesFr?: string[];

  @IsOmittable()
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  objectivesEn?: string[];

  @IsOmittable()
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  syllabusFr?: string[];

  @IsOmittable()
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(240, { each: true })
  syllabusEn?: string[];

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  durationFr?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  durationEn?: string;

  @IsOmittable()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category?: string;

  @IsOmittable()
  @IsEnum(TrainingLevel)
  level?: TrainingLevel;

  @IsOmittable()
  @IsEnum(TrainingFormat)
  format?: TrainingFormat;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(100)
  priceLabel?: string | null;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  nextSession?: string | null;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @MaxLength(500)
  imageUrl?: string | null;

  @IsOmittable()
  @IsBoolean()
  featured?: boolean;

  @IsOmittable()
  @IsBoolean()
  published?: boolean;
}
