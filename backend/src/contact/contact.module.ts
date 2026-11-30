import { Module } from '@nestjs/common';
import { ContactController } from './contact.controller';
import { ContactMailerService } from './contact-mailer.service';
import { ContactService } from './contact.service';

@Module({
  providers: [ContactService, ContactMailerService],
  controllers: [ContactController],
})
export class ContactModule {}
