import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOmittable } from '../../common/is-omittable';

export class ForgotPasswordDto {
  @IsEmail()
  email: string;

  @IsOmittable()
  @IsIn(['fr', 'en'])
  language?: 'fr' | 'en';
}

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  token: string;

  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(72)
  password: string;
}
