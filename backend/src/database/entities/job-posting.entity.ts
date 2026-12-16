import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EmploymentType } from './enums';
import { User } from './user.entity';
import { Assessment } from './assessment.entity';
import { JobApplication } from './job-application.entity';

@Entity('job_postings')
export class JobPosting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 180 })
  title: string;

  @Column({ name: 'company_name', length: 180 })
  companyName: string;

  @Column({ length: 150, default: 'Remote' })
  location: string;

  @Column({ name: 'employment_type', type: 'enum', enum: EmploymentType, default: EmploymentType.FULL_TIME })
  employmentType: EmploymentType;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'required_skills', type: 'jsonb', default: () => "'[]'" })
  requiredSkills: string[];

  @Column({ name: 'min_experience_years', type: 'float', default: 0 })
  minExperienceYears: number;

  @Column({ name: 'min_competency_score', type: 'float', default: 60 })
  minCompetencyScore: number;

  @Column({ name: 'salary_range', length: 120, nullable: true })
  salaryRange?: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'recruiter_id' })
  recruiterId: string;

  @ManyToOne(() => User, (user) => user.jobPostings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recruiter_id' })
  recruiter: User;

  @Column({ name: 'linked_assessment_id', nullable: true })
  linkedAssessmentId?: string;

  @ManyToOne(() => Assessment, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'linked_assessment_id' })
  linkedAssessment?: Assessment;

  @OneToMany(() => JobApplication, (app) => app.jobPosting)
  applications?: JobApplication[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
