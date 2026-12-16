import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/entities';
import { AttemptsService } from './attempts.service';
import { SubmitAttemptDto } from './dto/attempts.dto';

@ApiTags('Attempts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attempts')
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Roles(UserRole.CANDIDATE)
  @Post('start/:assessmentId')
  startAttempt(@Param('assessmentId') assessmentId: string, @CurrentUser() user: AuthUserPayload) {
    return this.attemptsService.startAttempt(assessmentId, user.id);
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':attemptId/submit')
  submitAttempt(
    @Param('attemptId') attemptId: string,
    @Body() dto: SubmitAttemptDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.attemptsService.submitAttempt(attemptId, user.id, dto);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('my')
  findMine(@CurrentUser() user: AuthUserPayload) {
    return this.attemptsService.findMine(user.id);
  }

  @Get(':attemptId')
  getOne(@Param('attemptId') attemptId: string, @CurrentUser() user: AuthUserPayload) {
    return this.attemptsService.getAttemptDetail(attemptId, user.id, user.role);
  }
}
