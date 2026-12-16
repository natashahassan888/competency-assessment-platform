import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/entities';
import { CompetenciesService } from './competencies.service';
import {
  AssociateCandidateCompetencyDto,
  CreateCompetencyDto,
  UpdateCompetencyDto,
} from './dto/competencies.dto';

@ApiTags('Competencies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('competencies')
export class CompetenciesController {
  constructor(private readonly competenciesService: CompetenciesService) {}

  @Get()
  findAll() {
    return this.competenciesService.findAll();
  }

  @Roles(UserRole.CANDIDATE)
  @Get('my')
  findMine(@CurrentUser() user: AuthUserPayload) {
    return this.competenciesService.findCandidateAssociations(user.id);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('my')
  associateMine(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: AssociateCandidateCompetencyDto,
  ) {
    return this.competenciesService.associateCandidateCompetency(user.id, dto);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('my/:id')
  removeMine(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.competenciesService.removeCandidateAssociation(user.id, id);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('ai-match')
  getSemanticMatch(@CurrentUser() user: AuthUserPayload) {
    return this.competenciesService.runSemanticCompetencyMatch(user.id);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('ai-recommendations')
  getAiRecommendations(@CurrentUser() user: AuthUserPayload) {
    return this.competenciesService.recommendAssessmentsForCandidate(user.id);
  }

  @Roles(UserRole.ADMIN, UserRole.RECRUITER)
  @Post()
  create(@Body() dto: CreateCompetencyDto) {
    return this.competenciesService.create(dto);
  }

  @Roles(UserRole.ADMIN, UserRole.RECRUITER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCompetencyDto) {
    return this.competenciesService.update(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.competenciesService.remove(id);
  }
}
