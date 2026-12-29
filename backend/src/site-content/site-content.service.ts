import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  CreateClientReferenceDto,
  CreateTeamMemberDto,
  UpdateSiteSettingsDto,
} from './dto/site-content.dto';

const SETTINGS_ID = 1;
const displayOrder = [{ position: 'asc' as const }, { id: 'asc' as const }];

@Injectable()
export class SiteContentService {
  constructor(private readonly prisma: PrismaService) {}

  /** Everything the public pages need, in one request. */
  async findPublished() {
    const visible = { where: { published: true }, orderBy: displayOrder };
    const [team, clients, settings] = await Promise.all([
      this.prisma.teamMember.findMany({
        ...visible,
        select: {
          id: true,
          name: true,
          roleFr: true,
          roleEn: true,
          imageUrl: true,
        },
      }),
      this.prisma.clientReference.findMany({
        ...visible,
        select: {
          id: true,
          name: true,
          projectFr: true,
          projectEn: true,
          imageUrl: true,
          websiteUrl: true,
        },
      }),
      this.getSettings(),
    ]);
    return { team, clients, settings };
  }

  getSettings() {
    return this.prisma.siteSettings.findUniqueOrThrow({
      where: { id: SETTINGS_ID },
      select: {
        email: true,
        phones: true,
        whatsapp: true,
        eamStatus: true,
        needsAnalysisEnabled: true,
      },
    });
  }

  async updateSettings(dto: UpdateSiteSettingsDto) {
    await this.prisma.siteSettings.update({
      where: { id: SETTINGS_ID },
      data: { ...dto, whatsapp: dto.whatsapp ?? null },
    });
    return this.getSettings();
  }

  findTeam() {
    return this.prisma.teamMember.findMany({ orderBy: displayOrder });
  }

  createTeamMember(data: CreateTeamMemberDto) {
    return this.prisma.teamMember.create({ data });
  }

  updateTeamMember(id: number, data: CreateTeamMemberDto) {
    return this.orNotFound(
      this.prisma.teamMember.update({ where: { id }, data }),
    );
  }

  removeTeamMember(id: number) {
    return this.orNotFound(this.prisma.teamMember.delete({ where: { id } }));
  }

  findClients() {
    return this.prisma.clientReference.findMany({ orderBy: displayOrder });
  }

  createClient(data: CreateClientReferenceDto) {
    return this.prisma.clientReference.create({ data });
  }

  updateClient(id: number, data: CreateClientReferenceDto) {
    return this.orNotFound(
      this.prisma.clientReference.update({ where: { id }, data }),
    );
  }

  removeClient(id: number) {
    return this.orNotFound(
      this.prisma.clientReference.delete({ where: { id } }),
    );
  }

  private async orNotFound<T>(query: PromiseLike<T>): Promise<T> {
    try {
      return await query;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') {
        throw new NotFoundException('Entry not found');
      }
      throw error;
    }
  }
}
