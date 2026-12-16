import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QuestionType } from './enums';
import { Assessment } from './assessment.entity';

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'assessment_id' })
  assessmentId: string;

  @ManyToOne(() => Assessment, (assessment) => assessment.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: Assessment;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ type: 'enum', enum: QuestionType, default: QuestionType.MCQ })
  type: QuestionType;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  options: string[];

  @Column({ name: 'correct_answer', type: 'text', default: '' })
  correctAnswer: string;

  @Column({ name: 'rubric_keywords', type: 'jsonb', default: () => "'[]'" })
  rubricKeywords: string[];

  @Column({ type: 'int', default: 10 })
  points: number;

  @Column({ name: 'order_index', type: 'int', default: 0 })
  orderIndex: number;
}
