import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  AssignmentStatus,
  AttemptStatus,
  Competency,
  Question,
  User,
  UserRole,
} from '../../database/entities';
import { AuditService } from '../audit/audit.service';
import {
  AssignAssessmentDto,
  CreateAssessmentDto,
  CreateQuestionDto,
  UpdateAssessmentDto,
  UpdateQuestionDto,
} from './dto/assessments.dto';

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectRepository(Assessment) private readonly assessmentRepo: Repository<Assessment>,
    @InjectRepository(Question) private readonly questionRepo: Repository<Question>,
    @InjectRepository(Competency) private readonly competencyRepo: Repository<Competency>,
    @InjectRepository(AssessmentAssignment)
    private readonly assignmentRepo: Repository<AssessmentAssignment>,
    @InjectRepository(AssessmentAttempt)
    private readonly attemptRepo: Repository<AssessmentAttempt>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly auditService: AuditService,
  ) {}

  async findAll(userRole: string, userId?: string) {
    const qb = this.assessmentRepo
      .createQueryBuilder('assessment')
      .leftJoinAndSelect('assessment.category', 'category')
      .leftJoinAndSelect('assessment.competencies', 'competencies')
      .leftJoinAndSelect('assessment.createdBy', 'createdBy')
      .loadRelationCountAndMap('assessment.questionCount', 'assessment.questions')
      .orderBy('assessment.createdAt', 'DESC');

    if (userRole === UserRole.CANDIDATE) {
      qb.where('assessment.isPublished = :pub', { pub: true });
    } else if (userRole === UserRole.RECRUITER && userId) {
      qb.where('assessment.createdById = :userId OR assessment.isPublished = :pub', {
        pub: true,
        userId,
      });
    }

    return qb.getMany();
  }

  async findOne(id: string, userRole: string, userId?: string) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id },
      relations: ['category', 'competencies', 'createdBy', 'questions'],
      order: { questions: { orderIndex: 'ASC' } },
    });

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    if (userRole === UserRole.CANDIDATE && !assessment.isPublished) {
      throw new ForbiddenException('Assessment is not published');
    }

    // Never expose correct answers or rubric keywords to candidates or non-owning organizations
    const isOwnerOrAdmin = userRole === UserRole.ADMIN || assessment.createdById === userId;
    if (!isOwnerOrAdmin && assessment.questions) {
      assessment.questions = assessment.questions.map((q) => ({
        ...q,
        correctAnswer: '',
        rubricKeywords: [],
      }));
    }

    return assessment;
  }

  async create(dto: CreateAssessmentDto, creatorId: string) {
    const competencies =
      dto.competencyIds && dto.competencyIds.length > 0
        ? await this.competencyRepo.findBy({ id: In(dto.competencyIds) })
        : [];

    const assessment = this.assessmentRepo.create({
      attemptLimit: dto.attemptLimit ?? 2,
      certify: dto.certify ?? true,
      title: dto.title.trim(),
      description: dto.description.trim(),
      instructions:
        dto.instructions?.trim() ||
        'Read each question carefully. Objective questions are graded automatically upon submission.',
      durationMinutes: dto.durationMinutes ?? 30,
      passingScore: dto.passingScore ?? 70,
      difficulty: dto.difficulty,
      tags: dto.tags ?? [],
      isPublished: dto.isPublished ?? true,
      categoryId: dto.categoryId,
      competencies,
      createdById: creatorId,
    });

    const saved = await this.assessmentRepo.save(assessment);

    if (dto.questions && dto.questions.length > 0) {
      const questions = dto.questions.map((q, index) =>
        this.questionRepo.create({
          assessmentId: saved.id,
          prompt: q.prompt,
          type: q.type,
          options: q.options ?? [],
          correctAnswer: q.correctAnswer,
          rubricKeywords: q.rubricKeywords ?? [],
          points: q.points ?? 10,
          orderIndex: q.orderIndex ?? index,
        }),
      );
      await this.questionRepo.save(questions);
    }

    await this.auditService.log({
      actorId: creatorId,
      action: 'ASSESSMENT_CREATED',
      entityType: 'Assessment',
      entityId: saved.id,
      metadata: { title: saved.title },
    });

    return this.assessmentRepo.findOne({
      where: { id: saved.id },
      relations: ['category', 'competencies', 'questions'],
    });
  }

  async update(id: string, dto: UpdateAssessmentDto, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id },
      relations: ['competencies'],
    });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('You can only modify assessments you created');
    }

    if (dto.competencyIds) {
      assessment.competencies =
        dto.competencyIds.length > 0
          ? await this.competencyRepo.findBy({ id: In(dto.competencyIds) })
          : [];
    }

    const { competencyIds: _c, ...scalarUpdates } = dto;
    Object.assign(assessment, scalarUpdates);
    return this.assessmentRepo.save(assessment);
  }

  async addQuestion(assessmentId: string, dto: CreateQuestionDto, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id: assessmentId },
      relations: ['questions'],
    });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('You can only add questions to assessments you created');
    }

    const question = this.questionRepo.create({
      assessmentId,
      prompt: dto.prompt,
      type: dto.type,
      options: dto.options ?? [],
      correctAnswer: dto.correctAnswer,
      rubricKeywords: dto.rubricKeywords ?? [],
      points: dto.points ?? 10,
      orderIndex: dto.orderIndex ?? (assessment.questions?.length || 0),
    });
    return this.questionRepo.save(question);
  }

  async updateQuestion(
    assessmentId: string,
    questionId: string,
    dto: UpdateQuestionDto,
    userId: string,
    userRole: string,
  ) {
    const assessment = await this.assessmentRepo.findOne({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('You can only edit questions on assessments you created');
    }

    const question = await this.questionRepo.findOne({ where: { id: questionId, assessmentId } });
    if (!question) throw new NotFoundException('Question not found');
    Object.assign(question, dto);
    return this.questionRepo.save(question);
  }

  async removeQuestion(assessmentId: string, questionId: string, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('You can only delete questions on assessments you created');
    }
    const question = await this.questionRepo.findOne({ where: { id: questionId, assessmentId } });
    if (!question) throw new NotFoundException('Question not found');
    await this.questionRepo.remove(question);
    return { deleted: true, id: questionId };
  }

  async remove(id: string, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({ where: { id } });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('You can only delete assessments you created');
    }
    if (await this.attemptRepo.countBy({ assessmentId: id }))
      throw new ForbiddenException('Archive by unpublishing tests with history');
    await this.assessmentRepo.remove(assessment);
    return { deleted: true, id };
  }

  async assignToCandidate(
    assessmentId: string,
    dto: AssignAssessmentDto,
    actorId: string,
    actorRole: string,
  ) {
    const assessment = await this.assessmentRepo.findOne({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (actorRole !== UserRole.ADMIN && assessment.createdById !== actorId) {
      throw new ForbiddenException('You can only assign assessments created by your organization');
    }
    if (!assessment.isPublished) {
      throw new BadRequestException('Publish the assessment before assigning it to candidates');
    }

    let candidate: User | null = null;
    if (dto.candidateId) {
      candidate = await this.userRepo.findOne({
        where: { id: dto.candidateId, role: UserRole.CANDIDATE },
      });
    } else if (dto.candidateEmail) {
      candidate = await this.userRepo
        .createQueryBuilder('u')
        .where('LOWER(u.email) = LOWER(:email)', { email: dto.candidateEmail.trim() })
        .andWhere('u.role = :role', { role: UserRole.CANDIDATE })
        .getOne();
    }

    if (!candidate) {
      throw new NotFoundException('Candidate account not found');
    }

    const existing = await this.assignmentRepo.findOne({
      where: { assessmentId, candidateId: candidate.id },
    });
    if (existing) {
      throw new ConflictException('This assessment is already assigned to the candidate');
    }

    const assignment = this.assignmentRepo.create({
      assessmentId,
      candidateId: candidate.id,
      assignedById: actorId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      notes: dto.notes,
      status: AssignmentStatus.ASSIGNED,
    });

    const saved = await this.assignmentRepo.save(assignment);
    await this.auditService.log({
      actorId,
      action: 'ASSESSMENT_ASSIGNED',
      entityType: 'AssessmentAssignment',
      entityId: saved.id,
      metadata: { assessmentId, candidateId: candidate.id },
    });

    return this.assignmentRepo.findOne({
      where: { id: saved.id },
      relations: ['candidate', 'assessment'],
    });
  }

  async getMyAssignments(candidateId: string) {
    return this.assignmentRepo.find({
      where: { candidateId },
      relations: ['assessment', 'assessment.category', 'assessment.competencies', 'assignedBy'],
      order: { assignedAt: 'DESC' },
    });
  }

  async getAssessmentAssignments(assessmentId: string, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('Access denied to assignments for this assessment');
    }
    return this.assignmentRepo.find({
      where: { assessmentId },
      relations: ['candidate', 'candidate.candidateProfile'],
      order: { assignedAt: 'DESC' },
    });
  }

  async getAssessmentResults(assessmentId: string, userId: string, userRole: string) {
    const assessment = await this.assessmentRepo.findOne({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (userRole !== UserRole.ADMIN && assessment.createdById !== userId) {
      throw new ForbiddenException('Access denied to results for this assessment');
    }

    return this.attemptRepo.find({
      where: { assessmentId, status: AttemptStatus.GRADED },
      relations: ['candidate', 'candidate.candidateProfile'],
      order: { submittedAt: 'DESC' },
    });
  }

  async listCandidatesForAssignment() {
    return this.userRepo.find({
      where: { role: UserRole.CANDIDATE, isActive: true },
      select: { id: true, fullName: true, email: true },
      order: { fullName: 'ASC' },
    });
  }
}
