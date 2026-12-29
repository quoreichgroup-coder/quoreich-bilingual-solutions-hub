import { JwtService } from '@nestjs/jwt';
import type { MailerService } from '../mail/mailer.service';
import type { PrismaService } from '../prisma.service';
import { PasswordResetService } from './password-reset.service';

vi.mock('bcrypt', () => ({ hash: vi.fn().mockResolvedValue('new-hash') }));

describe('PasswordResetService', () => {
  const user = { id: 5, email: 'a@example.com', active: true, tokenVersion: 2 };
  const jwt = new JwtService({ secret: 'test-secret' });
  const setup = (found: typeof user | null = user) => {
    const updateMany = vi.fn(({ where }: { where: { tokenVersion: number } }) =>
      Promise.resolve({ count: where.tokenVersion === 2 ? 1 : 0 }),
    );
    const send = vi.fn().mockResolvedValue(undefined);
    const service = new PasswordResetService(
      {
        user: {
          findUnique: vi.fn().mockResolvedValue(found),
          findUniqueOrThrow: vi.fn().mockResolvedValue(user),
          updateMany,
        },
      } as unknown as PrismaService,
      jwt,
      { send } as unknown as MailerService,
    );
    return { service, send, updateMany };
  };

  it('emails a link whose token sets the password', async () => {
    const { service, send, updateMany } = setup();
    service.request(' A@example.com ');
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());

    expect(send.mock.calls[0][0].to).toBe('a@example.com');
    const token = /#reset=(\S+)/.exec(send.mock.calls[0][0].text)?.[1] ?? '';
    await expect(service.reset(token, 'a new password')).resolves.toBe(
      'a@example.com',
    );
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 5, tokenVersion: 2, active: true },
      data: { password: 'new-hash', tokenVersion: { increment: 1 } },
    });
  });

  it('stays silent for unknown accounts', async () => {
    const { service, send } = setup(null);
    expect(() => service.request('nobody@example.com')).not.toThrow();
    await new Promise((resolve) => setImmediate(resolve));
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['a used link', { reset: 5, ver: 1 }],
    ['a session token', { sub: 5, ver: 2 }],
    ['a device token', { device: 'a@example.com' }],
  ])('refuses %s', async (_name, payload) => {
    const { service } = setup();
    await expect(
      service.reset(jwt.sign(payload), 'a new password'),
    ).rejects.toThrow('Invalid or expired reset link');
  });

  it('limits how many links one address can receive', () => {
    const { service } = setup();
    for (let i = 0; i < 3; i += 1) service.request('a@example.com');
    expect(() => service.request('a@example.com')).toThrow();
  });
});
