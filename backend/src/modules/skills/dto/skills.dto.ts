import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Backend Engineering' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({ example: 'APIs, distributed systems, and databases.' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateSkillDto {
  @ApiProperty({ example: 'NestJS' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty()
  @IsUUID()
  categoryId: string;

  @ApiPropertyOptional({ default: 1.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(2.0)
  difficultyWeight?: number;
}
