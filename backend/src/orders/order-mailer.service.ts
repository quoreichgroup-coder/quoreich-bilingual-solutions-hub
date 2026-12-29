import { Injectable, Logger } from '@nestjs/common';
import type { Currency, Order, OrderItem, Product } from '@prisma/client';
import { SiteContentService } from '../site-content/site-content.service';
import { MailerService } from '../mail/mailer.service';

type OrderWithItems = Order & {
  items: (OrderItem & { product: Pick<Product, 'name'> })[];
};
type Language = 'fr' | 'en';

const formatMoney = (amount: number, currency: Currency, language: Language) =>
  new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', {
    style: 'currency',
    currency,
  }).format(amount);

@Injectable()
export class OrderMailerService {
  private readonly logger = new Logger(OrderMailerService.name);

  constructor(
    private readonly mailer: MailerService,
    private readonly siteContent: SiteContentService,
  ) {}

  /** Never rejects: a mail failure is logged and the order stays valid. */
  async notify(
    order: OrderWithItems,
    customerEmail: string,
    language: Language = 'fr',
  ): Promise<void> {
    const results = await Promise.allSettled([
      this.notifyCompany(order, customerEmail),
      this.confirmToCustomer(order, customerEmail, language),
    ]);
    for (const [index, result] of results.entries()) {
      if (result.status === 'fulfilled') continue;
      const detail =
        result.reason instanceof Error
          ? result.reason.message
          : 'unknown error';
      this.logger.error(
        `${index === 0 ? 'Company' : 'Customer'} email failed for order ${order.id}: ${detail}`,
      );
    }
  }

  private async notifyCompany(order: OrderWithItems, customerEmail: string) {
    await this.mailer.send({
      replyTo: customerEmail,
      subject: `[QUOREICH] Nouvelle commande n° ${order.id}`,
      text: [
        ...this.lines(order, 'fr'),
        '',
        `Client : ${order.shippingName}`,
        `E-mail : ${customerEmail}`,
        `Téléphone : ${order.phone}`,
        `Adresse : ${[order.address, order.postalCode, order.city].filter(Boolean).join(', ')}`,
        '',
        'Paiement à la livraison. À traiter dans Admin > Commandes.',
      ].join('\n'),
    });
  }

  /**
   * Account addresses are not verified, so this must not repeat text typed at
   * checkout: anyone could use it to send their own message to a stranger.
   */
  private async confirmToCustomer(
    order: OrderWithItems,
    customerEmail: string,
    language: Language,
  ) {
    const fr = language === 'fr';
    const { phones } = await this.siteContent.getSettings();
    const call = phones.join(' / ');
    await this.mailer.send({
      to: customerEmail,
      subject: fr
        ? `Votre commande QUOREICH n° ${order.id}`
        : `Your QUOREICH order no. ${order.id}`,
      text: [
        fr
          ? 'Bonjour,\n\nMerci, nous avons bien reçu votre commande.'
          : 'Hello,\n\nThank you, we have received your order.',
        '',
        ...this.lines(order, language),
        '',
        fr
          ? 'Vous paierez en espèces à la livraison.'
          : 'You will pay in cash on delivery.',
        fr
          ? `Une question ? Répondez à cet e-mail${call && ` ou appelez le ${call}`}.`
          : `Any question? Reply to this email${call && ` or call ${call}`}.`,
        '',
        'QUOREICH GROUP',
      ].join('\n'),
    });
  }

  private lines(order: OrderWithItems, language: Language): string[] {
    const money = (amount: number) =>
      formatMoney(amount, order.currency, language);
    return [
      language === 'fr' ? `Commande n° ${order.id}` : `Order no. ${order.id}`,
      ...order.items.map(
        (item) =>
          `- ${item.quantity} × ${item.product.name} : ${money(Number(item.price) * item.quantity)}`,
      ),
      `Total : ${money(Number(order.total))}`,
    ];
  }
}
