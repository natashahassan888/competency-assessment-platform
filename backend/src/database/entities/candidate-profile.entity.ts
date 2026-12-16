import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('candidate_profiles')
export class CandidateProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @OneToOne(() => User, (user) => user.candidateProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 180, default: 'Software Professional' })
  headline: string;

  @Column({ type: 'text', default: '' })
  bio: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  skills: string[];

  @Column({ name: 'experience_years', type: 'float', default: 0 })
  experienceYears: number;

  @Column({ name: 'resume_text', type: 'text', default: '' })
  resumeText: string;

  @Column({ name: 'portfolio_url', length: 300, nullable: true })
  portfolioUrl?: string;

  @Column({ name: 'readiness_score', type: 'float', default: 0 })
  readinessScore: number;

  @Column({ name: 'competency_level', length: 40, default: 'FOUNDATIONAL' })
  competencyLevel: string;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
