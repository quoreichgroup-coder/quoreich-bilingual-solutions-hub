import { Module } from '@nestjs/common';
import { MinioService } from '../minio/minio.service';
import {
  AdminSiteContentController,
  SiteContentController,
} from './site-content.controller';
import { SiteContentService } from './site-content.service';

@Module({
  controllers: [SiteContentController, AdminSiteContentController],
  providers: [SiteContentService, MinioService],
  exports: [SiteContentService],
})
export class SiteContentModule {}
