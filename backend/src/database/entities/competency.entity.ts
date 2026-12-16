import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SkillCategory } from './skill-category.entity';

@Entity('competencies')
export class Competency {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 160 })
  name: string;

  @Column({ unique: true, length: 180 })
  slug: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'required_skills', type: 'jsonb', default: () => "'[]'" })
  requiredSkills: string[];

  @Column({ name: 'evidence_guidelines', type: 'text', default: '' })
  evidenceGuidelines: string;

  @Column({ name: 'category_id', nullable: true })
  categoryId?: string;

  @ManyToOne(() => SkillCategory, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category?: SkillCategory;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
