import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Competency } from './competency.entity';
import { User } from './user.entity';

@Entity('candidate_competencies')
@Unique(['candidateId', 'competencyId'])
export class CandidateCompetency {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: User;

  @Column({ name: 'competency_id' })
  competencyId: string;

  @ManyToOne(() => Competency, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'competency_id' })
  competency: Competency;

  @Column({ name: 'self_level', length: 30, default: 'INTERMEDIATE' })
  selfLevel: string;

  @Column({ name: 'evidence_summary', type: 'text', default: '' })
  evidenceSummary: string;

  @Column({ name: 'related_skills', type: 'jsonb', default: () => "'[]'" })
  relatedSkills: string[];

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
