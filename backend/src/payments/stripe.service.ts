import Stripe from 'stripe';
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

@Injectable()
export class StripeService {
  private stripe: Stripe | null = null;
  private readonly logger = new Logger(StripeService.name);

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY || '';
    if (!secretKey) {
      this.logger.warn(
        'Stripe secret key not configured – payment features will be unavailable',
      );
    } else {
      this.stripe = new Stripe(secretKey);
    }
  }

  async createPaymentIntent(amount: number, currency: string = 'usd') {
    if (!this.stripe) {
      throw new ServiceUnavailableException(
        'Stripe payments are unavailable because Stripe is not configured.',
      );
    }
    return this.stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
    });
  }
}
