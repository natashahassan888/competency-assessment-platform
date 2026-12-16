import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SkillCategory } from './skill-category.entity';

@Entity('skills')
export class Skill {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 120 })
  name: string;

  @Column({ unique: true, length: 140 })
  slug: string;

  @Column({ name: 'difficulty_weight', type: 'float', default: 1.0 })
  difficultyWeight: number;

  @Column({ name: 'category_id' })
  categoryId: string;

  @ManyToOne(() => SkillCategory, (category) => category.skills, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category: SkillCategory;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
