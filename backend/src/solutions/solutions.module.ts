import { Module } from '@nestjs/common';
import { SolutionsController } from './solutions.controller';
import { SolutionsService } from './solutions.service';
import { AdminSolutionsController } from './admin-solutions.controller';

@Module({
  controllers: [SolutionsController, AdminSolutionsController],
  providers: [SolutionsService],
})
export class SolutionsModule {}
