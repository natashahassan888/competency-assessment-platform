import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/entities';
import {
  ApplyJobDto,
  CreateJobDto,
  UpdateApplicationStatusDto,
  UpdateJobDto,
} from './dto/jobs.dto';
import { JobsService } from './jobs.service';

@ApiTags('Jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUserPayload) {
    return this.jobsService.findAll(user.id, user.role);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('applications/my')
  getMyApplications(@CurrentUser() user: AuthUserPayload) {
    return this.jobsService.getMyApplications(user.id);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Post()
  create(@Body() dto: CreateJobDto, @CurrentUser() user: AuthUserPayload) {
    return this.jobsService.create(dto, user.id);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateJobDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.jobsService.update(id, dto, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.jobsService.remove(id, user.id, user.role);
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':id/apply')
  apply(
    @Param('id') id: string,
    @Body() dto: ApplyJobDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.jobsService.apply(id, user.id, dto);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Get(':id/applications')
  getJobApplications(@Param('id') id: string, @CurrentUser() user: AuthUserPayload) {
    return this.jobsService.getJobApplications(id, user.id, user.role);
  }

  @Roles(UserRole.RECRUITER, UserRole.ADMIN)
  @Patch('applications/:applicationId/status')
  updateApplicationStatus(
    @Param('applicationId') applicationId: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.jobsService.updateApplicationStatus(applicationId, dto, user.id, user.role);
  }
}
