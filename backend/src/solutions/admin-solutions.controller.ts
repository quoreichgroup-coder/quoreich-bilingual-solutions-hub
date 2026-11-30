import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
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
  constructor(private readonly solutionsService: SolutionsService) {}

  @Get()
  findAll() {
    return this.solutionsService.findAll();
  }

  @Post()
  create(@Body() dto: CreateSolutionDto) {
    return this.solutionsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSolutionDto,
  ) {
    return this.solutionsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.solutionsService.remove(id);
  }
}
