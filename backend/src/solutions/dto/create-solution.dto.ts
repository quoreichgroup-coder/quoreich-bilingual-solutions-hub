import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  NotEquals,
  Matches,
  MaxLength,
} from 'class-validator';

export enum SolutionStatusDto {
  IDEA = 'IDEA',
  IN_DEVELOPMENT = 'IN_DEVELOPMENT',
  PILOT = 'PILOT',
  AVAILABLE = 'AVAILABLE',
}

export enum SolutionCtaDto {
  DEMO = 'DEMO',
  CONTACT = 'CONTACT',
}

export class CreateSolutionDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @NotEquals('quoreich-eam')
  @MaxLength(100)
  slug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nameFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nameEn: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  summaryFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  summaryEn: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  audienceFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  audienceEn: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  problemFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  problemEn: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  valuePropFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  valuePropEn: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  featuresFr: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  featuresEn: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  benefitsFr: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  benefitsEn: string[];

  @IsEnum(SolutionStatusDto)
  status: SolutionStatusDto;

  @IsEnum(SolutionCtaDto)
  ctaType: SolutionCtaDto;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitleFr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoDescriptionFr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoDescriptionEn?: string;

  @IsBoolean()
  featured: boolean;

  @IsBoolean()
  published: boolean;
}

export class UpdateSolutionDto {
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @NotEquals('quoreich-eam')
  @MaxLength(100)
  slug?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nameFr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  summaryFr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  summaryEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  audienceFr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  audienceEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  problemFr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  problemEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  valuePropFr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  valuePropEn?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  featuresFr?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  featuresEn?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  benefitsFr?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  benefitsEn?: string[];

  @IsOptional()
  @IsEnum(SolutionStatusDto)
  status?: SolutionStatusDto;

  @IsOptional()
  @IsEnum(SolutionCtaDto)
  ctaType?: SolutionCtaDto;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitleFr?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitleEn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoDescriptionFr?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoDescriptionEn?: string | null;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}
