import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TrainingsService } from './trainings.service';

@ApiTags('trainings')
@Controller('trainings')
export class TrainingsController {
  constructor(private readonly trainingsService: TrainingsService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  findPublished() {
    return this.trainingsService.findPublished();
  }

  @Get(':slug')
  @Header('Cache-Control', 'public, max-age=60')
  findPublishedBySlug(@Param('slug') slug: string) {
    return this.trainingsService.findPublishedBySlug(slug);
  }
}
