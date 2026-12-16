import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  AttemptAnswer,
  CandidateProfile,
  Certificate,
} from '../../database/entities';
import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Assessment,
      AssessmentAssignment,
      AssessmentAttempt,
      AttemptAnswer,
      CandidateProfile,
      Certificate,
    ]),
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}
