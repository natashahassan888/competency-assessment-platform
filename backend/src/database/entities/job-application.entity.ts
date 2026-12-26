import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { ApplicationStatus } from './enums';
import { JobPosting } from './job-posting.entity';
import { User } from './user.entity';

@Entity('job_applications')
@Unique(['jobPostingId', 'candidateId'])
export class JobApplication {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'job_posting_id' })
  jobPostingId: string;

  @ManyToOne(() => JobPosting, (job) => job.applications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_posting_id' })
  jobPosting: JobPosting;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => User, (user) => user.applications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: User;

  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.APPLIED })
  status: ApplicationStatus;

  @Column({ name: 'match_score', type: 'float', default: 0 })
  matchScore: number;

  @Column({ name: 'ai_match_breakdown', type: 'jsonb', nullable: true })
  aiMatchBreakdown?: Record<string, any>;

  @Column({ name: 'cover_note', type: 'text', nullable: true })
  coverNote?: string;

  @Column({ name: 'recruiter_notes', select: false, type: 'text', nullable: true })
  recruiterNotes?: string;

  @CreateDateColumn({ name: 'applied_at' })
  appliedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
