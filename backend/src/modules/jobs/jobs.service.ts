import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Assessment,
  AssessmentAssignment,
  CandidateProfile,
  JobApplication,
  JobPosting,
  RecruiterProfile,
  UserRole,
} from '../../database/entities';
import { AiClientService } from '../ai-client/ai-client.service';
import { AuditService } from '../audit/audit.service';
import { ApplyJobDto, CreateJobDto, UpdateApplicationStatusDto, UpdateJobDto } from './dto/jobs.dto';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(JobPosting) private readonly jobRepo: Repository<JobPosting>,
    @InjectRepository(JobApplication) private readonly appRepo: Repository<JobApplication>,
    @InjectRepository(CandidateProfile) private readonly candidateRepo: Repository<CandidateProfile>,
    @InjectRepository(RecruiterProfile) private readonly recruiterRepo: Repository<RecruiterProfile>,
    private readonly aiClient: AiClientService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(userId: string, userRole: string) {
    const qb = this.jobRepo
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.recruiter', 'recruiter')
      .leftJoinAndSelect('job.linkedAssessment', 'linkedAssessment')
      .loadRelationCountAndMap('job.applicationCount', 'job.applications')
      .orderBy('job.createdAt', 'DESC');

    if (userRole === UserRole.CANDIDATE) {
      qb.where('job.isActive = :active', { active: true });
    } else if (userRole === UserRole.RECRUITER) {
      qb.where('job.recruiterId = :userId', { userId });
    }

    const jobs = await qb.getMany();

    if (userRole !== UserRole.CANDIDATE) {
      return jobs;
    }

    const profile = await this.candidateRepo.findOne({ where: { userId } });
    const myApps = await this.appRepo.find({ where: { candidateId: userId } });
    const appByJob = new Map(myApps.map((a) => [a.jobPostingId, a]));

    return Promise.all(
      jobs.map(async (job) => {
        const aiMatch = await this.aiClient.matchCandidateToJob({
          candidate_skills: profile?.skills || [],
          candidate_resume_text: `${profile?.headline || ''} ${profile?.bio || ''} ${profile?.resumeText || ''}`,
          candidate_experience_years: profile?.experienceYears || 0,
          candidate_competency_score: profile?.readinessScore || 0,
          job_title: job.title,
          job_description: job.description,
          job_required_skills: job.requiredSkills || [],
          job_min_experience_years: job.minExperienceYears,
          job_min_competency_score: job.minCompetencyScore,
        });
        const existingApp = appByJob.get(job.id);
        return {
          ...job,
          aiMatch,
          myApplication: existingApp ?? null,
        };
      }),
    );
  }

  async create(dto: CreateJobDto, recruiterId: string) {
    const recruiterProfile = await this.recruiterRepo.findOne({ where: { userId: recruiterId } });
    const job = this.jobRepo.create({
      title: dto.title.trim(),
      companyName: dto.companyName?.trim() || recruiterProfile?.companyName || 'Hiring Partner',
      location: dto.location?.trim() || 'Remote',
      employmentType: dto.employmentType,
      description: dto.description.trim(),
      requiredSkills: dto.requiredSkills,
      minExperienceYears: dto.minExperienceYears ?? 0,
      minCompetencyScore: dto.minCompetencyScore ?? 60,
      salaryRange: dto.salaryRange,
      linkedAssessmentId: dto.linkedAssessmentId,
      recruiterId,
    });
    const saved = await this.jobRepo.save(job);
    await this.auditService.log({
      actorId: recruiterId,
      action: 'JOB_CREATED',
      entityType: 'JobPosting',
      entityId: saved.id,
      metadata: { title: saved.title },
    });
    return saved;
  }

  async update(id: string, dto: UpdateJobDto, userId: string, userRole: string) {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) {
      throw new NotFoundException('Job posting not found');
    }
    if (userRole !== UserRole.ADMIN && job.recruiterId !== userId) {
      throw new ForbiddenException('You can only edit your own job postings');
    }
    Object.assign(job, dto);
    return this.jobRepo.save(job);
  }

  async remove(id: string, userId: string, userRole: string) {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) {
      throw new NotFoundException('Job posting not found');
    }
    if (userRole !== UserRole.ADMIN && job.recruiterId !== userId) {
      throw new ForbiddenException('You can only delete your own job postings');
    }
    await this.jobRepo.remove(job);
    return { deleted: true, id };
  }

  async apply(jobId: string, candidateId: string, dto: ApplyJobDto) {
    const job = await this.jobRepo.findOne({ where: { id: jobId, isActive: true } });
    if (!job) {
      throw new NotFoundException('Active job posting not found');
    }
    const existing = await this.appRepo.findOne({ where: { jobPostingId: jobId, candidateId } });
    if (existing) {
      throw new ConflictException('You have already applied to this position');
    }

    const profile = await this.candidateRepo.findOne({ where: { userId: candidateId } });
    const aiMatch = await this.aiClient.matchCandidateToJob({
      candidate_skills: profile?.skills || [],
      candidate_resume_text: `${profile?.headline || ''} ${profile?.bio || ''} ${profile?.resumeText || ''}`,
      candidate_experience_years: profile?.experienceYears || 0,
      candidate_competency_score: profile?.readinessScore || 0,
      job_title: job.title,
      job_description: job.description,
      job_required_skills: job.requiredSkills || [],
      job_min_experience_years: job.minExperienceYears,
      job_min_competency_score: job.minCompetencyScore,
    });

    const application = this.appRepo.create({
      jobPostingId: jobId,
      candidateId,
      coverNote: dto.coverNote,
      matchScore: aiMatch.match_score,
      aiMatchBreakdown: aiMatch,
    });
    const saved = await this.appRepo.save(application);
    await this.auditService.log({
      actorId: candidateId,
      action: 'JOB_APPLIED',
      entityType: 'JobApplication',
      entityId: saved.id,
      metadata: { jobId, matchScore: aiMatch.match_score },
    });
    return saved;
  }

  async getMyApplications(candidateId: string) {
    return this.appRepo.find({
      where: { candidateId },
      relations: ['jobPosting', 'jobPosting.linkedAssessment'],
      order: { appliedAt: 'DESC' },
    });
  }

  async getJobApplications(jobId: string, userId: string, userRole: string) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException('Job posting not found');
    }
    if (userRole !== UserRole.ADMIN && job.recruiterId !== userId) {
      throw new ForbiddenException('You can only view applicants for your own job postings');
    }

    return this.appRepo.find({
      where: { jobPostingId: jobId },
      relations: ['candidate', 'candidate.candidateProfile', 'candidate.certificates'],
      order: { matchScore: 'DESC', appliedAt: 'ASC' },
    });
  }

  async updateApplicationStatus(
    applicationId: string,
    dto: UpdateApplicationStatusDto,
    userId: string,
    userRole: string,
  ) {
    const application = await this.appRepo.findOne({
      where: { id: applicationId },
      relations: ['jobPosting'],
    });
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    if (userRole !== UserRole.ADMIN && application.jobPosting.recruiterId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    application.status = dto.status;
    if (dto.recruiterNotes !== undefined) {
      application.recruiterNotes = dto.recruiterNotes;
    }
    // An existing invitation is reused when a stage is revisited.
    const saved = await this.appRepo.manager.transaction(async (m) => {
      const job = application.jobPosting;
      if (dto.status === 'TESTING' && job.linkedAssessmentId) {
        const exam = await m.findOneBy(Assessment, {
          id: job.linkedAssessmentId,
          createdById: job.recruiterId,
          isPublished: true,
        });
        if (!exam) throw new ForbiddenException('Choose your own published test');
        await m
          .createQueryBuilder()
          .insert()
          .into(AssessmentAssignment)
          .values({ assessmentId: exam.id, candidateId: application.candidateId, assignedById: userId })
          .orIgnore()
          .execute();
      }
      return m.save(application);
    });
    await this.auditService.log({
      actorId: userId,
      action: 'APPLICATION_STATUS_UPDATED',
      entityType: 'JobApplication',
      entityId: saved.id,
      metadata: { status: dto.status },
    });
    return saved;
  }
}
