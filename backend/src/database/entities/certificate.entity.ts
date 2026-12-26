import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Assessment } from './assessment.entity';
import { AssessmentAttempt } from './assessment-attempt.entity';

@Entity('certificates')
export class Certificate {
  @Column('jsonb', { nullable: true }) snapshot?: any;
  @Column({ nullable: true, type: 'timestamptz' }) expiresAt?: Date;

  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'certificate_code', unique: true, length: 64 })
  certificateCode: string;

  @Column({ length: 200 })
  title: string;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => User, (user) => user.certificates, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: User;

  @Column({ name: 'assessment_id' })
  assessmentId: string;

  @ManyToOne(() => Assessment, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: Assessment;

  @Column({ name: 'attempt_id', unique: true })
  attemptId: string;

  @OneToOne(() => AssessmentAttempt, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'attempt_id' })
  attempt: AssessmentAttempt;

  @Column({ name: 'score_percentage', type: 'float' })
  scorePercentage: number;

  @Column({ name: 'competency_tier', length: 60, default: 'CERTIFIED' })
  competencyTier: string;

  @Column({ name: 'is_revoked', default: false })
  isRevoked: boolean;

  @CreateDateColumn({ name: 'issued_at' })
  issuedAt: Date;
}
