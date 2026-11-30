import { ContactInquiryStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateContactStatusDto {
  @IsEnum(ContactInquiryStatus)
  status!: ContactInquiryStatus;
}
