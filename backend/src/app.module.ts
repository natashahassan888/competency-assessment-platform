import { AwardDesign, FreezeAward } from './modules/certificates/design';
import { StudyController } from './modules/ai-client/study.controller';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  AttemptAnswer,
  AuditLog,
  CandidateCompetency,
  CandidateProfile,
  Certificate,
  Competency,
  JobApplication,
  JobPosting,
  Question,
  RecruiterProfile,
  Skill,
  SkillCategory,
  User,
} from './database/entities';
import { HealthController } from './health.controller';
import { AdminModule } from './modules/admin/admin.module';
import { AiClientModule } from './modules/ai-client/ai-client.module';
import { AssessmentsModule } from './modules/assessments/assessments.module';
import { AttemptsModule } from './modules/attempts/attempts.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { CompetenciesModule } from './modules/competencies/competencies.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { SkillsModule } from './modules/skills/skills.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<number>('DB_PORT', 5432)),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASSWORD', 'postgres'),
        database: config.get<string>('DB_NAME', 'skillassess_ai'),
        subscribers: [FreezeAward],
        entities: [
          AwardDesign,
          User,
          CandidateProfile,
          RecruiterProfile,
          SkillCategory,
          Skill,
          Competency,
          CandidateCompetency,
          Assessment,
          AssessmentAssignment,
          Question,
          AssessmentAttempt,
          AttemptAnswer,
          JobPosting,
          JobApplication,
          Certificate,
          AuditLog,
        ],
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
      }),
    }),
    AuditModule,
    AiClientModule,
    AuthModule,
    SkillsModule,
    CompetenciesModule,
    AssessmentsModule,
    AttemptsModule,
    JobsModule,
    CertificatesModule,
    AdminModule,
  ],
  controllers: [HealthController, StudyController],
})
export class AppModule {}
