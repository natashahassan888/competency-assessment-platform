import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AssessmentAttempt } from './assessment-attempt.entity';
import { Question } from './question.entity';

@Entity('attempt_answers')
export class AttemptAnswer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'attempt_id' })
  attemptId: string;

  @ManyToOne(() => AssessmentAttempt, (attempt) => attempt.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attempt_id' })
  attempt: AssessmentAttempt;

  @Column({ name: 'question_id' })
  questionId: string;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @Column({ name: 'selected_option', type: 'text', nullable: true })
  selectedOption?: string;

  @Column({ name: 'text_response', type: 'text', nullable: true })
  textResponse?: string;

  @Column({ name: 'is_correct', default: false })
  isCorrect: boolean;

  @Column({ name: 'earned_points', type: 'float', default: 0 })
  earnedPoints: number;

  @Column({ name: 'ai_feedback', type: 'jsonb', nullable: true })
  aiFeedback?: Record<string, any>;
}
