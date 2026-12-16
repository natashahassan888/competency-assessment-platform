import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Assessment,
  AssessmentAttempt,
  AttemptStatus,
  Certificate,
  JobApplication,
  JobPosting,
  RecruiterProfile,
  User,
  UserRole,
} from '../../database/entities';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(RecruiterProfile) private readonly recruiterRepo: Repository<RecruiterProfile>,
    @InjectRepository(Assessment) private readonly assessmentRepo: Repository<Assessment>,
    @InjectRepository(AssessmentAttempt) private readonly attemptRepo: Repository<AssessmentAttempt>,
    @InjectRepository(Certificate) private readonly certRepo: Repository<Certificate>,
    @InjectRepository(JobPosting) private readonly jobRepo: Repository<JobPosting>,
    @InjectRepository(JobApplication) private readonly appRepo: Repository<JobApplication>,
    private readonly auditService: AuditService,
  ) {}

  async getAnalytics() {
    const [
      totalUsers,
      candidatesCount,
      recruitersCount,
      adminsCount,
      assessmentsCount,
      gradedAttempts,
      passedAttempts,
      certificatesCount,
      activeJobsCount,
      applicationsCount,
      recentAudits,
    ] = await Promise.all([
      this.userRepo.count(),
      this.userRepo.count({ where: { role: UserRole.CANDIDATE } }),
      this.userRepo.count({ where: { role: UserRole.RECRUITER } }),
      this.userRepo.count({ where: { role: UserRole.ADMIN } }),
      this.assessmentRepo.count(),
      this.attemptRepo.count({ where: { status: AttemptStatus.GRADED } }),
      this.attemptRepo.count({ where: { status: AttemptStatus.GRADED, passed: true } }),
      this.certRepo.count({ where: { isRevoked: false } }),
      this.jobRepo.count({ where: { isActive: true } }),
      this.appRepo.count(),
      this.auditService.findRecent(15),
    ]);

    const passRate =
      gradedAttempts > 0 ? Number(((passedAttempts / gradedAttempts) * 100).toFixed(1)) : 0;

    return {
      users: {
        total: totalUsers,
        candidates: candidatesCount,
        recruiters: recruitersCount,
        admins: adminsCount,
      },
      assessments: {
        total: assessmentsCount,
        gradedAttempts,
        passedAttempts,
        passRate,
      },
      certificatesIssued: certificatesCount,
      jobs: {
        active: activeJobsCount,
        totalApplications: applicationsCount,
      },
      recentAudits,
    };
  }

  getUsers() {
    return this.userRepo.find({
      relations: ['candidateProfile', 'recruiterProfile'],
      order: { createdAt: 'DESC' },
    });
  }

  async toggleUserActive(userId: string, isActive: boolean, actorId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.isActive = isActive;
    const saved = await this.userRepo.save(user);
    await this.auditService.log({
      actorId,
      action: isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
      entityType: 'User',
      entityId: userId,
    });
    return saved;
  }

  async verifyRecruiter(userId: string, isVerified: boolean, actorId: string) {
    const profile = await this.recruiterRepo.findOne({ where: { userId } });
    if (!profile) {
      throw new NotFoundException('Recruiter profile not found');
    }
    profile.isVerified = isVerified;
    const saved = await this.recruiterRepo.save(profile);
    await this.auditService.log({
      actorId,
      action: isVerified ? 'RECRUITER_VERIFIED' : 'RECRUITER_UNVERIFIED',
      entityType: 'RecruiterProfile',
      entityId: profile.id,
      metadata: { userId },
    });
    return saved;
  }

  getAuditLogs() {
    return this.auditService.findRecent(100);
  }
}
