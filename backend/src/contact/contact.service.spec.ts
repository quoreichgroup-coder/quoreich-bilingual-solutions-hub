import {
  ContactInquiryStatus,
  ContactInquiryType,
  ContactNotificationStatus,
  type ContactInquiry,
} from '@prisma/client';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ContactMailerService } from './contact-mailer.service';
import { ContactService } from './contact.service';
import { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto';

const now = new Date('2026-11-22T00:00:00.000Z');
const inquiry: ContactInquiry = {
  id: 1,
  fullName: 'Awa Ouédraogo',
  company: 'Société Minière du Sahel',
  email: 'awa@example.bf',
  phone: null,
  country: 'Burkina Faso',
  inquiryType: ContactInquiryType.DEMO,
  topic: 'QUOREICH EAM',
  message: 'Nous souhaitons une démonstration de la solution.',
  consentAt: now,
  status: ContactInquiryStatus.NEW,
  notificationStatus: ContactNotificationStatus.PENDING,
  createdAt: now,
  updatedAt: now,
};

const dto: CreateContactInquiryDto = {
  fullName: inquiry.fullName,
  company: inquiry.company,
  email: inquiry.email,
  phone: '',
  country: inquiry.country,
  inquiryType: 'demo',
  topic: inquiry.topic ?? '',
  message: inquiry.message,
  consent: true,
};

describe('ContactService', () => {
  const contactInquiry = {
    create: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  };
  const prisma = { contactInquiry } as unknown as PrismaService;
  const mailer = { sendInquiry: vi.fn() } as unknown as ContactMailerService;
  const service = new ContactService(prisma, mailer);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    contactInquiry.create.mockResolvedValue(inquiry);
    contactInquiry.findUnique.mockResolvedValue(inquiry);
    contactInquiry.update.mockImplementation(
      async ({
        data,
      }: {
        data: { notificationStatus?: ContactNotificationStatus };
      }) => ({
        ...inquiry,
        ...data,
      }),
    );
    vi.mocked(mailer.sendInquiry).mockResolvedValue(undefined);
  });

  it('stores a consented inquiry and reports successful email notification', async () => {
    await expect(service.create(dto)).resolves.toEqual({
      id: inquiry.id,
      notificationStatus: ContactNotificationStatus.SENT,
    });
    expect(contactInquiry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        inquiryType: ContactInquiryType.DEMO,
        consentAt: expect.any(Date),
        phone: null,
      }),
    });
    expect(mailer.sendInquiry).toHaveBeenCalledWith(inquiry);
    expect(contactInquiry.update).toHaveBeenCalledWith({
      where: { id: inquiry.id },
      data: { notificationStatus: ContactNotificationStatus.SENT },
    });
  });

  it('keeps the inquiry and exposes failed email delivery for retry', async () => {
    vi.mocked(mailer.sendInquiry).mockRejectedValue(
      new Error('SMTP unavailable'),
    );

    await expect(service.create(dto)).resolves.toEqual({
      id: inquiry.id,
      notificationStatus: ContactNotificationStatus.FAILED,
    });
    expect(contactInquiry.create).toHaveBeenCalledOnce();
    expect(contactInquiry.update).toHaveBeenCalledWith({
      where: { id: inquiry.id },
      data: { notificationStatus: ContactNotificationStatus.FAILED },
    });
  });

  it('does not send a duplicate email when retrying an already-notified inquiry', async () => {
    contactInquiry.findUnique.mockResolvedValue({
      ...inquiry,
      notificationStatus: ContactNotificationStatus.SENT,
    });

    await expect(service.retryNotification(inquiry.id)).resolves.toEqual({
      id: inquiry.id,
      notificationStatus: ContactNotificationStatus.SENT,
    });
    expect(mailer.sendInquiry).not.toHaveBeenCalled();
  });
});
