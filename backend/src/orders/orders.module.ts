import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { SiteContentModule } from '../site-content/site-content.module';
import { OrderMailerService } from './order-mailer.service';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';

@Module({
  imports: [MailModule, SiteContentModule],
  providers: [OrdersService, OrderMailerService],
  controllers: [OrdersController],
})
export class OrdersModule {}
