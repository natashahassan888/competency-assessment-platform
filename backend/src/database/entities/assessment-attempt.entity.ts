import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AttemptStatus } from './enums';
import { Assessment } from './assessment.entity';
import { User } from './user.entity';
import { AttemptAnswer } from './attempt-answer.entity';

@Entity('assessment_attempts')
export class AssessmentAttempt {
  @Column('jsonb', { default: [] }) draft: any[];
  @Column({ type: 'timestamptz', nullable: true }) deadline?: Date;

  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'assessment_id' })
  assessmentId: string;

  @ManyToOne(() => Assessment, (assessment) => assessment.attempts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: Assessment;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => User, (user) => user.attempts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: User;

  @Column({ type: 'enum', enum: AttemptStatus, default: AttemptStatus.IN_PROGRESS })
  status: AttemptStatus;

  @CreateDateColumn({ name: 'started_at' })
  startedAt: Date;

  @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @Column({ type: 'float', default: 0 })
  score: number;

  @Column({ name: 'max_score', type: 'float', default: 0 })
  maxScore: number;

  @Column({ type: 'float', default: 0 })
  percentage: number;

  @Column({ default: false })
  passed: boolean;

  @Column({ name: 'ai_analysis', type: 'jsonb', nullable: true })
  aiAnalysis?: Record<string, any>;

  @OneToMany(() => AttemptAnswer, (ans) => ans.attempt, { cascade: true })
  answers?: AttemptAnswer[];
}
