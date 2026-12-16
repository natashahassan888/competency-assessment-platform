import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  AttemptStatus,
  CandidateCompetency,
  CandidateProfile,
  Competency,
  SkillCategory,
} from '../../database/entities';
import { AiClientService } from '../ai-client/ai-client.service';
import {
  AssociateCandidateCompetencyDto,
  CreateCompetencyDto,
  UpdateCompetencyDto,
} from './dto/competencies.dto';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class CompetenciesService {
  constructor(
    @InjectRepository(Competency) private readonly competencyRepo: Repository<Competency>,
    @InjectRepository(SkillCategory) private readonly categoryRepo: Repository<SkillCategory>,
    @InjectRepository(CandidateCompetency) private readonly candCompRepo: Repository<CandidateCompetency>,
    @InjectRepository(CandidateProfile) private readonly profileRepo: Repository<CandidateProfile>,
    @InjectRepository(Assessment) private readonly assessmentRepo: Repository<Assessment>,
    @InjectRepository(AssessmentAttempt) private readonly attemptRepo: Repository<AssessmentAttempt>,
    @InjectRepository(AssessmentAssignment) private readonly assignmentRepo: Repository<AssessmentAssignment>,
    private readonly aiClient: AiClientService,
  ) {}

  findAll() {
    return this.competencyRepo.find({
      relations: ['category'],
      order: { name: 'ASC' },
    });
  }

  async create(dto: CreateCompetencyDto) {
    const slug = slugify(dto.name);
    const existing = await this.competencyRepo.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException('A competency with this name already exists');
    }
    if (dto.categoryId) {
      const cat = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
      if (!cat) throw new NotFoundException('Skill category not found');
    }

    const comp = this.competencyRepo.create({
      name: dto.name.trim(),
      slug,
      description: dto.description.trim(),
      requiredSkills: dto.requiredSkills ?? [],
      evidenceGuidelines: dto.evidenceGuidelines ?? '',
      categoryId: dto.categoryId,
    });
    return this.competencyRepo.save(comp);
  }

  async update(id: string, dto: UpdateCompetencyDto) {
    const comp = await this.competencyRepo.findOne({ where: { id } });
    if (!comp) throw new NotFoundException('Competency not found');
    if (dto.name) {
      comp.name = dto.name.trim();
      comp.slug = slugify(dto.name);
    }
    if (dto.description !== undefined) comp.description = dto.description.trim();
    if (dto.requiredSkills !== undefined) comp.requiredSkills = dto.requiredSkills;
    if (dto.evidenceGuidelines !== undefined) comp.evidenceGuidelines = dto.evidenceGuidelines;
    if (dto.categoryId !== undefined) comp.categoryId = dto.categoryId;
    return this.competencyRepo.save(comp);
  }

  async remove(id: string) {
    const comp = await this.competencyRepo.findOne({ where: { id } });
    if (!comp) throw new NotFoundException('Competency not found');
    await this.competencyRepo.remove(comp);
    return { deleted: true, id };
  }

  findCandidateAssociations(candidateId: string) {
    return this.candCompRepo.find({
      where: { candidateId },
      relations: ['competency', 'competency.category'],
      order: { updatedAt: 'DESC' },
    });
  }

  async associateCandidateCompetency(candidateId: string, dto: AssociateCandidateCompetencyDto) {
    const competency = await this.competencyRepo.findOne({ where: { id: dto.competencyId } });
    if (!competency) {
      throw new NotFoundException('Competency not found');
    }

    let assoc = await this.candCompRepo.findOne({
      where: { candidateId, competencyId: dto.competencyId },
    });

    if (!assoc) {
      assoc = this.candCompRepo.create({
        candidateId,
        competencyId: dto.competencyId,
      });
    }

    assoc.selfLevel = dto.selfLevel ?? assoc.selfLevel ?? 'INTERMEDIATE';
    assoc.evidenceSummary = dto.evidenceSummary ?? assoc.evidenceSummary ?? '';
    assoc.relatedSkills = dto.relatedSkills ?? assoc.relatedSkills ?? [];

    return this.candCompRepo.save(assoc);
  }

  async removeCandidateAssociation(candidateId: string, associationId: string) {
    const assoc = await this.candCompRepo.findOne({
      where: { id: associationId, candidateId },
    });
    if (!assoc) throw new NotFoundException('Competency association not found');
    await this.candCompRepo.remove(assoc);
    return { deleted: true, id: associationId };
  }

  async runSemanticCompetencyMatch(candidateId: string) {
    const [profile, associations, competencies] = await Promise.all([
      this.profileRepo.findOne({ where: { userId: candidateId } }),
      this.candCompRepo.find({
        where: { candidateId },
        relations: ['competency'],
      }),
      this.competencyRepo.find({ relations: ['category'] }),
    ]);

    const evidenceItems = [
      ...(profile?.skills || []).map((skill) => ({
        label: `Profile skill: ${skill}`,
        text: skill,
      })),
      ...associations.map((assoc) => ({
        label: `${assoc.competency?.name || 'Competency'} (${assoc.selfLevel})`,
        text: [assoc.competency?.name, assoc.evidenceSummary, ...(assoc.relatedSkills || [])]
          .filter(Boolean)
          .join('. '),
      })),
    ];

    const experienceSummary = [
      profile?.headline,
      profile?.bio,
      profile?.resumeText,
      profile?.experienceYears ? `${profile.experienceYears} years of experience` : '',
    ]
      .filter(Boolean)
      .join('. ');

    return this.aiClient.matchCompetencies({
      candidate_skills: profile?.skills || [],
      candidate_experience: experienceSummary,
      candidate_evidence: evidenceItems,
      competencies: competencies.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        category: c.category?.name || 'General',
        required_skills: c.requiredSkills || [],
      })),
    });
  }

  async recommendAssessmentsForCandidate(candidateId: string) {
    // 1. Compute real semantic competency gaps via Sentence Transformer AI service
    const matchResult = await this.runSemanticCompetencyMatch(candidateId);

    // 2. Fetch published assessments and candidate's completed/passed attempts & assignments
    const [profile, publishedAssessments, candidateAttempts, assignments] = await Promise.all([
      this.profileRepo.findOne({ where: { userId: candidateId } }),
      this.assessmentRepo.find({
        where: { isPublished: true },
        relations: ['competencies', 'category'],
      }),
      this.attemptRepo.find({
        where: { candidateId, status: AttemptStatus.GRADED },
      }),
      this.assignmentRepo.find({ where: { candidateId } }),
    ]);

    // Exclude already-completed/passed assessments so candidates only see eligible next assessments
    const completedAssessmentIds = new Set(
      candidateAttempts.map((a) => a.assessmentId),
    );
    const assignedIds = new Set(assignments.map((a) => a.assessmentId));

    const eligibleAssessments = publishedAssessments.filter(
      (a) => !completedAssessmentIds.has(a.id),
    );

    if (eligibleAssessments.length === 0) {
      return {
        model_name: matchResult.model_name,
        competency_gaps: matchResult.competency_gaps,
        recommendations: [],
        message: 'You have completed all currently published assessments.',
      };
    }

    const gapInputs =
      matchResult.competency_gaps.length > 0
        ? matchResult.competency_gaps.map((g) => ({
            id: g.competency_id,
            name: g.competency_name,
            description: g.explanation,
            gap_score: Number((100 - g.similarity_score).toFixed(2)),
          }))
        : matchResult.matched_competencies.slice(-2).map((m) => ({
            id: m.competency_id,
            name: m.competency_name,
            description: m.explanation,
            gap_score: Number((100 - m.similarity_score).toFixed(2)),
          }));

    const aiRecs = await this.aiClient.recommendAssessments({
      competency_gaps: gapInputs,
      candidate_skills: profile?.skills || [],
      available_assessments: eligibleAssessments.map((a) => ({
        id: a.id,
        title: a.title,
        description: a.description,
        difficulty: a.difficulty,
        competency_ids: (a.competencies || []).map((c) => c.id),
        competency_names: (a.competencies || []).map((c) => c.name),
        tags: a.tags || [],
        is_assigned: assignedIds.has(a.id),
      })),
      limit: 5,
    });

    const assessmentMap = new Map(eligibleAssessments.map((a) => [a.id, a]));
    return {
      model_name: aiRecs.model_name,
      competency_gaps: matchResult.competency_gaps,
      recommendations: aiRecs.recommendations.map((rec) => ({
        ...rec,
        assessment: assessmentMap.get(rec.assessment_id),
      })),
    };
  }
}
