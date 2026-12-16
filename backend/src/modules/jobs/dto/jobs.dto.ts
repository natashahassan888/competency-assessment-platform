import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { ApplicationStatus, EmploymentType } from '../../../database/entities';

export class CreateJobDto {
  @ApiProperty({ example: 'Senior Backend Engineer (NestJS)' })
  @IsString()
  @MinLength(3)
  title: string;

  @ApiPropertyOptional({ example: 'TechCorp Global' })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ example: 'Remote / Hybrid' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ enum: EmploymentType, default: EmploymentType.FULL_TIME })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiProperty()
  @IsString()
  @MinLength(15)
  description: string;

  @ApiProperty({ type: [String], example: ['TypeScript', 'NestJS', 'PostgreSQL'] })
  @IsArray()
  @IsString({ each: true })
  requiredSkills: string[];

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minExperienceYears?: number;

  @ApiPropertyOptional({ default: 65 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  minCompetencyScore?: number;

  @ApiPropertyOptional({ example: '$90,000 - $125,000' })
  @IsOptional()
  @IsString()
  salaryRange?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  linkedAssessmentId?: string;
}

export class UpdateJobDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSkills?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryRange?: string;
}

export class ApplyJobDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverNote?: string;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({ enum: ApplicationStatus })
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recruiterNotes?: string;
}
