import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AssessmentDifficulty } from './enums';
import { User } from './user.entity';
import { SkillCategory } from './skill-category.entity';
import { Question } from './question.entity';
import { AssessmentAttempt } from './assessment-attempt.entity';
import { Competency } from './competency.entity';

@Entity('assessments')
export class Assessment {
  @Column({ default: 2 }) attemptLimit: number;
  @Column({ default: true }) certify: boolean;

  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 180 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text', default: '' })
  instructions: string;

  @Column({ name: 'duration_minutes', type: 'int', default: 30 })
  durationMinutes: number;

  @Column({ name: 'passing_score', type: 'int', default: 70 })
  passingScore: number;

  @Column({ type: 'enum', enum: AssessmentDifficulty, default: AssessmentDifficulty.INTERMEDIATE })
  difficulty: AssessmentDifficulty;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  tags: string[];

  @Column({ name: 'is_published', default: true })
  isPublished: boolean;

  @Column({ name: 'category_id', nullable: true })
  categoryId?: string;

  @ManyToOne(() => SkillCategory, (cat) => cat.assessments, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category?: SkillCategory;

  @ManyToMany(() => Competency)
  @JoinTable({
    name: 'assessment_competencies',
    joinColumn: { name: 'assessment_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'competency_id', referencedColumnName: 'id' },
  })
  competencies?: Competency[];

  @Column({ name: 'created_by_id' })
  createdById: string;

  @ManyToOne(() => User, (user) => user.createdAssessments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @OneToMany(() => Question, (q) => q.assessment, { cascade: true })
  questions?: Question[];

  @OneToMany(() => AssessmentAttempt, (attempt) => attempt.assessment)
  attempts?: AssessmentAttempt[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
