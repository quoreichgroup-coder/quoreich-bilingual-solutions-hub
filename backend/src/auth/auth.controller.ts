import {
  Controller,
  Post,
  Body,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService, DEVICE_TOKEN_DAYS } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { PasswordResetService } from './password-reset.service';
import { LoginDto } from './dto/login.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard';
import { extractCookie, extractSessionCookie } from './jwt.strategy';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';

const SESSION_COOKIE = 'quoreich_session';
const DEVICE_COOKIE = 'quoreich_device';
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite:
      process.env.NODE_ENV === 'production'
        ? ('strict' as const)
        : ('lax' as const),
    path: '/api/v1',
    maxAge: SESSION_MAX_AGE,
  };
}

function clearedSessionCookieOptions() {
  const { maxAge: _maxAge, ...options } = sessionCookieOptions();
  return options;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.register(dto);
    response.cookie(SESSION_COOKIE, result.token, sessionCookieOptions());
    return { user: result.user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Login and establish a secure session cookie' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: { headers?: { cookie?: string } },
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(
      dto,
      extractCookie(request, DEVICE_COOKIE),
    );
    response.cookie(DEVICE_COOKIE, result.deviceToken, {
      ...sessionCookieOptions(),
      maxAge: DEVICE_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    });
    response.cookie(SESSION_COOKIE, result.token, sessionCookieOptions());
    return { user: result.user };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Email a password reset link, if the account exists',
  })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    this.passwordReset.request(dto.email, dto.language);
    return { ok: true };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Set a new password with an emailed token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    const email = await this.passwordReset.reset(dto.token, dto.password);
    this.authService.clearLoginAttempts(email);
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: { headers?: { cookie?: string } },
    @Res({ passthrough: true }) response: Response,
  ) {
    response.clearCookie(SESSION_COOKIE, clearedSessionCookieOptions());
    await this.authService.revokeSessions(extractSessionCookie(request));
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() request: { user: { userId: number } }) {
    return this.authService.getCurrentUser(request.user.userId);
  }
}
