import { Logger } from '@nestjs/common';
import type { MailerService } from '../mail/mailer.service';
import type { SiteContentService } from '../site-content/site-content.service';
import { OrderMailerService } from './order-mailer.service';

const order = {
  id: 12,
  total: '30000',
  currency: 'XOF',
  shippingName: 'Awa Typed Name',
  phone: '70000000',
  address: 'Rue 1',
  city: 'Ouagadougou',
  postalCode: '01',
  items: [{ quantity: 2, price: '15000', product: { name: 'Panier' } }],
} as unknown as Parameters<OrderMailerService['notify']>[0];

describe('OrderMailerService', () => {
  const send = vi.fn();
  const service = new OrderMailerService(
    { send } as unknown as MailerService,
    {
      getSettings: vi.fn().mockResolvedValue({ phones: ['+226 70 00 00 01'] }),
    } as unknown as SiteContentService,
  );
  const sent = (index: number) => send.mock.calls[index][0];

  beforeEach(() => send.mockReset().mockResolvedValue(undefined));

  it('emails the company and the customer', async () => {
    await service.notify(order, 'awa@example.com');

    expect(send).toHaveBeenCalledTimes(2);
    expect(sent(0).to).toBeUndefined();
    expect(sent(0).replyTo).toBe('awa@example.com');
    expect(sent(0).text).toContain('Awa Typed Name');
    expect(sent(0).text).toMatch(/2 × Panier : 30\s000\sF\s?CFA/);
    expect(sent(1).to).toBe('awa@example.com');
    expect(sent(1).subject).toBe('Votre commande QUOREICH n° 12');
    expect(sent(1).text).toContain('ou appelez le +226 70 00 00 01.');
  });

  it('keeps checkout text out of the customer email', async () => {
    await service.notify(order, 'awa@example.com', 'en');

    expect(sent(1).subject).toBe('Your QUOREICH order no. 12');
    for (const typed of ['Awa Typed Name', '70000000', 'Rue 1', 'Ouagadougou'])
      expect(sent(1).text).not.toContain(typed);
  });

  it('logs failures without rejecting', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    send.mockRejectedValueOnce(new Error('smtp down'));

    await expect(
      service.notify(order, 'awa@example.com'),
    ).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(
      'Company email failed for order 12: smtp down',
    );
  });
});
