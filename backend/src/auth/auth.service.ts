import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '@prisma/client';
import { LoginAttempts } from './login-attempts';

export const DEVICE_TOKEN_DAYS = 180;
export const PASSWORD_ROUNDS = 12;
/** Compared when no account matches, so response times do not reveal accounts. */
const UNKNOWN_ACCOUNT_HASH =
  '$2b$12$fxLZQVwMxeS9W4KO3hdopu2A1lxn5KSoStcqU0vhqHMjVK/QR8zCu';

@Injectable()
export class AuthService {
  private readonly loginAttempts = new LoginAttempts();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const hashed = await bcrypt.hash(dto.password, PASSWORD_ROUNDS);
    let user;
    try {
      user = await this.prisma.user.create({
        data: {
          email: dto.email.trim().toLowerCase(),
          password: hashed,
          role: Role.CLIENT,
          active: true,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
    const token = this.signToken(user);
    return { user: this.publicUser(user), token };
  }

  async validateUser(
    email: string,
    pass: string,
    deviceToken: string | null = null,
  ) {
    const normalizedEmail = email.trim().toLowerCase();
    // A browser that already signed in has its own counter, so strangers
    // guessing passwords cannot lock the owner out.
    const attemptsKey = (await this.isKnownDevice(deviceToken, normalizedEmail))
      ? `device:${normalizedEmail}`
      : normalizedEmail;
    this.loginAttempts.register(attemptsKey);
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    const valid = await bcrypt.compare(
      pass,
      user?.password ?? UNKNOWN_ACCOUNT_HASH,
    );
    if (!user || !user.active || !valid) return null;

    this.loginAttempts.clear(attemptsKey);
    if (bcrypt.getRounds(user.password) < PASSWORD_ROUNDS) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { password: await bcrypt.hash(pass, PASSWORD_ROUNDS) },
      });
    }
    return user;
  }

  async login(dto: LoginDto, deviceToken: string | null = null) {
    const user = await this.validateUser(dto.email, dto.password, deviceToken);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const token = this.signToken(user);
    // Has no subject, so it is never accepted as a session.
    const device = this.jwtService.sign(
      { device: user.email },
      { expiresIn: `${DEVICE_TOKEN_DAYS}d` },
    );
    return { user: this.publicUser(user), token, deviceToken: device };
  }

  /** Called once the owner has proved who they are by resetting. */
  clearLoginAttempts(email: string) {
    this.loginAttempts.clear(email);
  }

  private async isKnownDevice(token: string | null, email: string) {
    if (!token) return false;
    try {
      const payload = await this.jwtService.verifyAsync<{ device?: string }>(
        token,
      );
      return payload.device === email;
    } catch {
      return false;
    }
  }

  /** Signs the account out everywhere. Unusable tokens are ignored. */
  async revokeSessions(token: string | null) {
    if (!token) return;
    let payload: { sub?: number; ver?: number };
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      return;
    }
    if (!Number.isInteger(payload.sub)) return;
    await this.prisma.user.updateMany({
      where: { id: payload.sub, tokenVersion: payload.ver ?? 0 },
      data: { tokenVersion: { increment: 1 } },
    });
  }

  async getCurrentUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, active: true },
    });
    if (!user || !user.active) {
      throw new UnauthorizedException('Account is unavailable');
    }
    return user;
  }

  private signToken(user: { id: number; role: Role; tokenVersion: number }) {
    return this.jwtService.sign({
      sub: user.id,
      role: user.role,
      ver: user.tokenVersion,
    });
  }

  private publicUser(user: {
    id: number;
    email: string;
    role: Role;
    active: boolean;
  }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      active: user.active,
    };
  }
}
