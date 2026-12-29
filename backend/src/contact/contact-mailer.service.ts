import { Injectable } from '@nestjs/common';
import type { ContactInquiry } from '@prisma/client';
import { MailerService } from '../mail/mailer.service';

@Injectable()
export class ContactMailerService {
  constructor(private readonly mailer: MailerService) {}

  async sendInquiry(inquiry: ContactInquiry): Promise<void> {
    await this.mailer.send({
      replyTo: inquiry.email,
      subject: `[QUOREICH] Nouvelle demande ${inquiry.inquiryType.toLowerCase()}`,
      text: [
        `Nom : ${inquiry.fullName}`,
        `Entreprise : ${inquiry.company}`,
        `E-mail : ${inquiry.email}`,
        `Téléphone : ${inquiry.phone || 'Non renseigné'}`,
        `Pays : ${inquiry.country}`,
        `Type : ${inquiry.inquiryType}`,
        `Solution ou service : ${inquiry.topic || 'Non renseigné'}`,
        '',
        inquiry.message,
      ].join('\n'),
    });
  }
}
