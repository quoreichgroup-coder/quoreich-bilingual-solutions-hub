import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { MinioService } from '../minio/minio.service';

@Module({
  providers: [ProductsService, MinioService],
  controllers: [ProductsController],
  exports: [ProductsService],
})
export class ProductsModule {}
