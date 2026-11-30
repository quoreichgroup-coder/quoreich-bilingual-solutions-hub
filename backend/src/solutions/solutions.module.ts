import { Module } from '@nestjs/common';
import { MinioService } from '../minio/minio.service';
import { SolutionsController } from './solutions.controller';
import { SolutionsService } from './solutions.service';
import { AdminSolutionsController } from './admin-solutions.controller';

@Module({
  controllers: [SolutionsController, AdminSolutionsController],
  providers: [SolutionsService, MinioService],
})
export class SolutionsModule {}
