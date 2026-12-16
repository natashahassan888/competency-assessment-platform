import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Skill, SkillCategory } from '../../database/entities';
import { CreateCategoryDto, CreateSkillDto } from './dto/skills.dto';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class SkillsService {
  constructor(
    @InjectRepository(SkillCategory) private readonly categoryRepo: Repository<SkillCategory>,
    @InjectRepository(Skill) private readonly skillRepo: Repository<Skill>,
  ) {}

  findAllCategories() {
    return this.categoryRepo.find({
      relations: ['skills'],
      order: { name: 'ASC' },
    });
  }

  findAllSkills() {
    return this.skillRepo.find({
      relations: ['category'],
      order: { name: 'ASC' },
    });
  }

  async createCategory(dto: CreateCategoryDto) {
    const slug = slugify(dto.name);
    const existing = await this.categoryRepo.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException('Skill category already exists');
    }
    const category = this.categoryRepo.create({
      name: dto.name.trim(),
      slug,
      description: dto.description || '',
    });
    return this.categoryRepo.save(category);
  }

  async createSkill(dto: CreateSkillDto) {
    const category = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
    if (!category) {
      throw new NotFoundException('Skill category not found');
    }
    const slug = slugify(dto.name);
    const existing = await this.skillRepo.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException('Skill already exists');
    }
    const skill = this.skillRepo.create({
      name: dto.name.trim(),
      slug,
      categoryId: dto.categoryId,
      difficultyWeight: dto.difficultyWeight ?? 1.0,
    });
    return this.skillRepo.save(skill);
  }

  async deleteSkill(id: string) {
    const skill = await this.skillRepo.findOne({ where: { id } });
    if (!skill) {
      throw new NotFoundException('Skill not found');
    }
    await this.skillRepo.remove(skill);
    return { deleted: true, id };
  }
}
