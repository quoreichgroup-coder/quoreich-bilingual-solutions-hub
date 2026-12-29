import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { UsersModule } from './users/users.module';
import { SolutionsModule } from './solutions/solutions.module';
import { ContactModule } from './contact/contact.module';
import { TrainingsModule } from './trainings/trainings.module';
import { SiteContentModule } from './site-content/site-content.module';
import { validateEnvironment } from './environment';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }]),
    PrismaModule,
    AuthModule,
    ProductsModule,
    OrdersModule,
    UsersModule,
    SolutionsModule,
    TrainingsModule,
    ContactModule,
    SiteContentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
