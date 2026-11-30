import { Module } from '@nestjs/common';
import { MinioService } from '../minio/minio.service';
import { AdminTrainingsController } from './admin-trainings.controller';
import { TrainingsController } from './trainings.controller';
import { TrainingsService } from './trainings.service';

@Module({
  controllers: [TrainingsController, AdminTrainingsController],
  providers: [TrainingsService, MinioService],
})
export class TrainingsModule {}
