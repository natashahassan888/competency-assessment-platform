import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateCompetencyDto {
  @ApiProperty({ example: 'Relational Database Architecture' })
  @IsString()
  @MinLength(3)
  name: string;

  @ApiProperty({ example: 'Designing normalized PostgreSQL schemas, indexes, and transactional queries.' })
  @IsString()
  @MinLength(10)
  description: string;

  @ApiPropertyOptional({ type: [String], example: ['PostgreSQL', 'SQL', 'Indexing', 'TypeORM'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSkills?: string[];

  @ApiPropertyOptional({ example: 'Provide schema design examples, query optimization, or ORM models.' })
  @IsOptional()
  @IsString()
  evidenceGuidelines?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}

export class UpdateCompetencyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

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
  @IsString()
  evidenceGuidelines?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}

export class AssociateCandidateCompetencyDto {
  @ApiProperty()
  @IsUUID()
  competencyId: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], default: 'INTERMEDIATE' })
  @IsOptional()
  @IsEnum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'])
  selfLevel?: string;

  @ApiPropertyOptional({ example: 'Built REST APIs with TypeORM migrations and B-tree indexing in PostgreSQL.' })
  @IsOptional()
  @IsString()
  evidenceSummary?: string;

  @ApiPropertyOptional({ type: [String], example: ['PostgreSQL', 'TypeORM'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  relatedSkills?: string[];
}
