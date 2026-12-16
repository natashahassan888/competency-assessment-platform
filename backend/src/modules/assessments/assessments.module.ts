import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  Competency,
  Question,
  User,
} from '../../database/entities';
import { AssessmentsController } from './assessments.controller';
import { AssessmentsService } from './assessments.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Assessment,
      Question,
      Competency,
      AssessmentAssignment,
      AssessmentAttempt,
      User,
    ]),
  ],
  controllers: [AssessmentsController],
  providers: [AssessmentsService],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
