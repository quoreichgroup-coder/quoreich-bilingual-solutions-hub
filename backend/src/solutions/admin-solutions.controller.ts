import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { MinioService, type UploadedImage } from '../minio/minio.service';
import {
  CreateSolutionDto,
  UpdateSolutionDto,
} from './dto/create-solution.dto';
import { SolutionsService } from './solutions.service';

@ApiTags('admin solutions')
@ApiCookieAuth('session')
@Controller('admin/solutions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminSolutionsController {
  constructor(
    private readonly solutionsService: SolutionsService,
    private readonly minioService: MinioService,
  ) {}

  @Post('upload-image')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  async uploadImage(@UploadedFile() file?: UploadedImage) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }
    const url = await this.minioService.upload(file);
    return { url };
  }

  @Get()
  findAll() {
    return this.solutionsService.findAll();
  }

  @Post()
  create(@Body() dto: CreateSolutionDto) {
    return this.solutionsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateSolutionDto) {
    return this.solutionsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.solutionsService.remove(id);
  }
}
