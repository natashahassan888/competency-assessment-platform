import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Assessment,
  AssessmentAttempt,
  Certificate,
  JobApplication,
  JobPosting,
  RecruiterProfile,
  User,
} from '../../database/entities';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      RecruiterProfile,
      Assessment,
      AssessmentAttempt,
      Certificate,
      JobPosting,
      JobApplication,
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
