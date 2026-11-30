import { ServiceUnavailableException } from '@nestjs/common';
import { StripeService } from './stripe.service';

describe('StripeService', () => {
  it('returns an explicit service-unavailable error when Stripe is not configured', async () => {
    const originalKey = process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_SECRET_KEY;

    try {
      const service = new StripeService();

      await expect(service.createPaymentIntent(2500)).rejects.toMatchObject({
        status: 503,
        message:
          'Stripe payments are unavailable because Stripe is not configured.',
      } satisfies Partial<ServiceUnavailableException>);
    } finally {
      if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY;
      else process.env.STRIPE_SECRET_KEY = originalKey;
    }
  });
});
