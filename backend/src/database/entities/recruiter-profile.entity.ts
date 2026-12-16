import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('recruiter_profiles')
export class RecruiterProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @OneToOne(() => User, (user) => user.recruiterProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'company_name', length: 180, default: 'Independent Recruiter' })
  companyName: string;

  @Column({ name: 'company_website', length: 300, nullable: true })
  companyWebsite?: string;

  @Column({ length: 120, default: 'Technology' })
  industry: string;

  @Column({ length: 120, default: 'Talent Acquisition' })
  department: string;

  @Column({ name: 'is_verified', default: false })
  isVerified: boolean;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
