import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/entities';
import { AssessmentsService } from './assessments.service';
import {
  AssignAssessmentDto,
  CreateAssessmentDto,
  CreateQuestionDto,
  UpdateAssessmentDto,
  UpdateQuestionDto,
} from './dto/assessments.dto';

@ApiTags('Assessments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.findAll(user.role, user.id);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('assigned/my')
  getMyAssignments(@CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.getMyAssignments(user.id);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Get('organization/candidates')
  listCandidates() {
    return this.assessmentsService.listCandidatesForAssignment();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.findOne(id, user.role, user.id);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Post()
  create(@Body() dto: CreateAssessmentDto, @CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.create(dto, user.id);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAssessmentDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.assessmentsService.update(id, dto, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Post(':id/questions')
  addQuestion(
    @Param('id') id: string,
    @Body() dto: CreateQuestionDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.assessmentsService.addQuestion(id, dto, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Patch(':id/questions/:questionId')
  updateQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.assessmentsService.updateQuestion(id, questionId, dto, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Delete(':id/questions/:questionId')
  removeQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.assessmentsService.removeQuestion(id, questionId, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Post(':id/assign')
  assign(
    @Param('id') id: string,
    @Body() dto: AssignAssessmentDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.assessmentsService.assignToCandidate(id, dto, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Get(':id/assignments')
  getAssignments(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.getAssessmentAssignments(id, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Get(':id/results')
  getResults(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.getAssessmentResults(id, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.remove(id, user.id, user.role);
  }
}
