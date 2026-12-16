import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from './enums';
import { CandidateProfile } from './candidate-profile.entity';
import { RecruiterProfile } from './recruiter-profile.entity';
import { Assessment } from './assessment.entity';
import { AssessmentAttempt } from './assessment-attempt.entity';
import { JobPosting } from './job-posting.entity';
import { JobApplication } from './job-application.entity';
import { Certificate } from './certificate.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 180 })
  email: string;

  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @Column({ name: 'full_name', length: 150 })
  fullName: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CANDIDATE })
  role: UserRole;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => CandidateProfile, (profile) => profile.user)
  candidateProfile?: CandidateProfile;

  @OneToOne(() => RecruiterProfile, (profile) => profile.user)
  recruiterProfile?: RecruiterProfile;

  @OneToMany(() => Assessment, (assessment) => assessment.createdBy)
  createdAssessments?: Assessment[];

  @OneToMany(() => AssessmentAttempt, (attempt) => attempt.candidate)
  attempts?: AssessmentAttempt[];

  @OneToMany(() => JobPosting, (job) => job.recruiter)
  jobPostings?: JobPosting[];

  @OneToMany(() => JobApplication, (application) => application.candidate)
  applications?: JobApplication[];

  @OneToMany(() => Certificate, (cert) => cert.candidate)
  certificates?: Certificate[];
}
