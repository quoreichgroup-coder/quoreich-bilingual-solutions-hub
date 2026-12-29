import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SolutionStatus } from '@prisma/client';

/** Local uploads are served by MinIO over plain HTTP. */
const production = process.env.NODE_ENV === 'production';
const imageUrlRules = {
  protocols: production ? ['https'] : ['http', 'https'],
  require_protocol: true,
  require_tld: production,
};
const PHONE = /^\+?[0-9][0-9 ]{7,19}$/;

export class CreateTeamMemberDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  roleFr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  roleEn: string;

  @IsOptional()
  @IsUrl(imageUrlRules)
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsInt()
  @Min(0)
  @Max(1000)
  position: number;

  @IsBoolean()
  published: boolean;
}

export class CreateClientReferenceDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  projectFr?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  projectEn?: string | null;

  @IsOptional()
  @IsUrl(imageUrlRules)
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @MaxLength(2048)
  websiteUrl?: string | null;

  @IsInt()
  @Min(0)
  @Max(1000)
  position: number;

  @IsBoolean()
  published: boolean;
}

// The admin always sends the whole form.
export class UpdateSiteSettingsDto {
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsArray()
  @ArrayMaxSize(4)
  @IsString({ each: true })
  @Matches(PHONE, { each: true, message: 'Invalid phone number' })
  phones: string[];

  @IsOptional()
  @Matches(/^\+[0-9][0-9 ]{7,19}$/, { message: 'Invalid WhatsApp number' })
  whatsapp?: string | null;

  @IsEnum(SolutionStatus)
  eamStatus: SolutionStatus;

  @IsBoolean()
  needsAnalysisEnabled: boolean;
}
