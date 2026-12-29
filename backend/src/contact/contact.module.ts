import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { ContactController } from './contact.controller';
import { ContactMailerService } from './contact-mailer.service';
import { ContactService } from './contact.service';

@Module({
  imports: [MailModule],
  providers: [ContactService, ContactMailerService],
  controllers: [ContactController],
})
export class ContactModule {}
