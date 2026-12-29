import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { MinioService, type UploadedImage } from '../minio/minio.service';
import {
  CreateClientReferenceDto,
  CreateTeamMemberDto,
  UpdateSiteSettingsDto,
} from './dto/site-content.dto';
import { SiteContentService } from './site-content.service';

@ApiTags('site content')
@Controller('site-content')
export class SiteContentController {
  constructor(private readonly content: SiteContentService) {}

  @Get()
  findPublished() {
    return this.content.findPublished();
  }
}

@ApiTags('admin site content')
@ApiCookieAuth('session')
@Controller('admin/site-content')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminSiteContentController {
  constructor(
    private readonly content: SiteContentService,
    private readonly minioService: MinioService,
  ) {}

  @Post('upload-image')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  async uploadImage(@UploadedFile() file?: UploadedImage) {
    if (!file) throw new BadRequestException('Image file is required');
    return { url: await this.minioService.upload(file) };
  }

  @Get('settings')
  getSettings() {
    return this.content.getSettings();
  }

  @Put('settings')
  updateSettings(@Body() dto: UpdateSiteSettingsDto) {
    return this.content.updateSettings(dto);
  }

  @Get('team')
  findTeam() {
    return this.content.findTeam();
  }

  @Post('team')
  createTeamMember(@Body() dto: CreateTeamMemberDto) {
    return this.content.createTeamMember(dto);
  }

  @Put('team/:id')
  updateTeamMember(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateTeamMemberDto,
  ) {
    return this.content.updateTeamMember(id, dto);
  }

  @Delete('team/:id')
  removeTeamMember(@Param('id', ParseIdPipe) id: number) {
    return this.content.removeTeamMember(id);
  }

  @Get('clients')
  findClients() {
    return this.content.findClients();
  }

  @Post('clients')
  createClient(@Body() dto: CreateClientReferenceDto) {
    return this.content.createClient(dto);
  }

  @Put('clients/:id')
  updateClient(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateClientReferenceDto,
  ) {
    return this.content.updateClient(id, dto);
  }

  @Delete('clients/:id')
  removeClient(@Param('id', ParseIdPipe) id: number) {
    return this.content.removeClient(id);
  }
}
