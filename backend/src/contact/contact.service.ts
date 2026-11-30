import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  ContactInquiryStatus,
  ContactInquiryType,
  ContactNotificationStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { ContactMailerService } from './contact-mailer.service';
import { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto';

const inquiryTypes: Record<
  CreateContactInquiryDto['inquiryType'],
  ContactInquiryType
> = {
  general: ContactInquiryType.GENERAL,
  demo: ContactInquiryType.DEMO,
  quote: ContactInquiryType.QUOTE,
  partnership: ContactInquiryType.PARTNERSHIP,
};

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: ContactMailerService,
  ) {}

  async create(dto: CreateContactInquiryDto) {
    const inquiry = await this.prisma.contactInquiry.create({
      data: {
        fullName: dto.fullName.trim(),
        company: dto.company.trim(),
        email: dto.email.trim(),
        phone: dto.phone?.trim() || null,
        country: dto.country.trim(),
        inquiryType: inquiryTypes[dto.inquiryType],
        topic: dto.topic?.trim() || null,
        message: dto.message.trim(),
        consentAt: new Date(),
      },
    });
    const notified = await this.sendNotification(inquiry.id);

    return {
      id: notified.id,
      notificationStatus: notified.notificationStatus,
    };
  }

  findAll() {
    return this.prisma.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateStatus(id: number, status: ContactInquiryStatus) {
    await this.requireInquiry(id);
    return this.prisma.contactInquiry.update({
      where: { id },
      data: { status },
      select: { id: true, status: true, updatedAt: true },
    });
  }

  async retryNotification(id: number) {
    const inquiry = await this.requireInquiry(id);
    if (inquiry.notificationStatus === ContactNotificationStatus.SENT) {
      return { id, notificationStatus: ContactNotificationStatus.SENT };
    }
    const updated = await this.sendNotification(id);
    return { id, notificationStatus: updated.notificationStatus };
  }

  private async requireInquiry(id: number) {
    const inquiry = await this.prisma.contactInquiry.findUnique({
      where: { id },
    });
    if (!inquiry) throw new NotFoundException('Contact inquiry not found.');
    return inquiry;
  }

  private async sendNotification(id: number) {
    const inquiry = await this.requireInquiry(id);
    try {
      await this.mailer.sendInquiry(inquiry);
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : 'Unknown email delivery error.';
      this.logger.error(
        `Email notification failed for contact inquiry ${id}: ${detail}`,
      );
      return this.prisma.contactInquiry.update({
        where: { id },
        data: { notificationStatus: ContactNotificationStatus.FAILED },
      });
    }
    return this.prisma.contactInquiry.update({
      where: { id },
      data: { notificationStatus: ContactNotificationStatus.SENT },
    });
  }
}
