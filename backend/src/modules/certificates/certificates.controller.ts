import { Design, AwardDesign, awardPdf } from './design';
import { DataSource } from 'typeorm';
import { Certificate } from '../../database/entities';
import {
  Body,
  Res,
  NotFoundException,
  ParseUUIDPipe,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/entities';
import { CertificatesService } from './certificates.service';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(
    private db: DataSource,
    private readonly certificatesService: CertificatesService,
  ) {}

  // Only administrators can publish template versions.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('design')
  async design() {
    return (
      (await this.db.manager.findOne(AwardDesign, { where: {}, order: { id: 'DESC' } }))?.design ||
      new Design()
    );
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('design')
  save(@Body() design: Design) {
    return this.db.manager.save(AwardDesign, { design });
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CANDIDATE)
  @Get(':id/pdf')
  async pdf(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() u: AuthUserPayload, @Res() res) {
    const c = await this.db.manager.findOne(Certificate, {
      where: { id, candidateId: u.id },
      relations: ['candidate'],
    });
    if (!c || c.isRevoked || (c.expiresAt && c.expiresAt < new Date()))
      throw new NotFoundException('Award unavailable');
    await awardPdf(c, res);
  }
  @Get('verify/:code')
  verify(@Param('code') code: string) {
    return this.certificatesService.verifyByCode(code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CANDIDATE)
  @Get('my')
  findMine(@CurrentUser() user: AuthUserPayload) {
    return this.certificatesService.findByCandidate(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Get('organization')
  findOrganizationCerts(@CurrentUser() user: AuthUserPayload) {
    return this.certificatesService.findByOrganizationCreator(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get()
  findAll() {
    return this.certificatesService.findAll();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/revoke')
  toggleRevoke(
    @Param('id') id: string,
    @Body('isRevoked') isRevoked: boolean,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.certificatesService.toggleRevoke(id, Boolean(isRevoked), user.id);
  }
}
