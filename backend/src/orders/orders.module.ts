import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { OrderMailerService } from './order-mailer.service';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';

@Module({
  imports: [MailModule],
  providers: [OrdersService, OrderMailerService],
  controllers: [OrdersController],
})
export class OrdersModule {}
