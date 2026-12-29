import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { MailerService } from '../mail/mailer.service';
import { PrismaService } from '../prisma.service';
import { PASSWORD_ROUNDS } from './auth.service';
import { LoginAttempts } from './login-attempts';

const LINK_MINUTES = 30;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);
  private readonly requests = new LoginAttempts(3, 60 * 60_000);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailer: MailerService,
  ) {}

  /**
   * Returns before looking the account up, so neither the answer nor its
   * timing tells whether the address is registered.
   */
  request(email: string, language: 'fr' | 'en' = 'fr'): void {
    const normalizedEmail = email.trim().toLowerCase();
    this.requests.register(normalizedEmail);
    this.sendLink(normalizedEmail, language).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : 'unknown error';
      this.logger.error(`Password reset email failed: ${detail}`);
    });
  }

  /** Sets the password, signs out every device and returns the email. */
  async reset(token: string, password: string): Promise<string> {
    const invalid = new BadRequestException('Invalid or expired reset link');
    let payload: { reset?: number; ver?: number };
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw invalid;
    }
    if (!Number.isInteger(payload.reset) || !Number.isInteger(payload.ver)) {
      throw invalid;
    }
    const hashed = await bcrypt.hash(password, PASSWORD_ROUNDS);
    // Raising the version also makes the link single-use.
    const updated = await this.prisma.user.updateMany({
      where: { id: payload.reset, tokenVersion: payload.ver, active: true },
      data: { password: hashed, tokenVersion: { increment: 1 } },
    });
    if (updated.count !== 1) throw invalid;
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: payload.reset },
      select: { email: true },
    });
    return user.email;
  }

  private async sendLink(email: string, language: 'fr' | 'en') {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, active: true, tokenVersion: true },
    });
    if (!user || !user.active) return;

    // Has no subject, so it is never accepted as a session.
    const token = this.jwtService.sign(
      { reset: user.id, ver: user.tokenVersion },
      { expiresIn: `${LINK_MINUTES}m` },
    );
    const shop =
      process.env.MARKETPLACE_FRONTEND_URL || 'http://localhost:5174';
    // A fragment is never sent to servers, so the token stays out of logs.
    const link = new URL('/', shop);
    link.hash = `reset=${token}`;
    const fr = language === 'fr';
    await this.mailer.send({
      to: email,
      subject: fr
        ? 'Réinitialiser votre mot de passe QUOREICH'
        : 'Reset your QUOREICH password',
      text: fr
        ? `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable ${LINK_MINUTES} minutes) :\n\n${link}\n\nSi vous n'avez rien demandé, ignorez cet e-mail.\n\nQUOREICH GROUP`
        : `Hello,\n\nTo choose a new password, open this link (valid for ${LINK_MINUTES} minutes):\n\n${link}\n\nIf you did not ask for this, ignore this email.\n\nQUOREICH GROUP`,
    });
  }
}
