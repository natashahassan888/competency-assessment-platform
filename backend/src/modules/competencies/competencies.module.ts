import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  CandidateCompetency,
  CandidateProfile,
  Competency,
  SkillCategory,
} from '../../database/entities';
import { CompetenciesController } from './competencies.controller';
import { CompetenciesService } from './competencies.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Competency,
      SkillCategory,
      CandidateCompetency,
      CandidateProfile,
      Assessment,
      AssessmentAttempt,
      AssessmentAssignment,
    ]),
  ],
  controllers: [CompetenciesController],
  providers: [CompetenciesService],
  exports: [CompetenciesService],
})
export class CompetenciesModule {}
