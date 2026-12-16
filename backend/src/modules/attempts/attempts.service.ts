import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  AssignmentStatus,
  AttemptAnswer,
  AttemptStatus,
  CandidateProfile,
  Certificate,
  QuestionType,
  UserRole,
} from '../../database/entities';
import { AiClientService } from '../ai-client/ai-client.service';
import { AuditService } from '../audit/audit.service';
import { SubmitAttemptDto } from './dto/attempts.dto';

@Injectable()
export class AttemptsService {
  constructor(
    @InjectRepository(Assessment) private readonly assessmentRepo: Repository<Assessment>,
    @InjectRepository(AssessmentAssignment)
    private readonly assignmentRepo: Repository<AssessmentAssignment>,
    @InjectRepository(AssessmentAttempt) private readonly attemptRepo: Repository<AssessmentAttempt>,
    @InjectRepository(AttemptAnswer) private readonly answerRepo: Repository<AttemptAnswer>,
    @InjectRepository(CandidateProfile) private readonly profileRepo: Repository<CandidateProfile>,
    @InjectRepository(Certificate) private readonly certRepo: Repository<Certificate>,
    private readonly aiClient: AiClientService,
    private readonly auditService: AuditService,
  ) {}

  async startAttempt(assessmentId: string, candidateId: string) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id: assessmentId },
      relations: ['questions', 'category', 'competencies'],
      order: { questions: { orderIndex: 'ASC' } },
    });
    if (!assessment || !assessment.isPublished) {
      throw new NotFoundException('Published assessment not found');
    }

    const assignment = await this.assignmentRepo.findOne({
      where: { assessmentId, candidateId },
    });
    if (assignment && assignment.status === AssignmentStatus.ASSIGNED) {
      assignment.status = AssignmentStatus.IN_PROGRESS;
      await this.assignmentRepo.save(assignment);
    }

    const existingInProgress = await this.attemptRepo.findOne({
      where: { assessmentId, candidateId, status: AttemptStatus.IN_PROGRESS },
    });

    const attempt =
      existingInProgress ??
      (await this.attemptRepo.save(
        this.attemptRepo.create({
          assessmentId,
          candidateId,
          status: AttemptStatus.IN_PROGRESS,
          maxScore: (assessment.questions || []).reduce((sum, q) => sum + q.points, 0),
        }),
      ));

    const sanitizedQuestions = (assessment.questions || []).map((q) => ({
      id: q.id,
      prompt: q.prompt,
      type: q.type,
      options: q.options,
      points: q.points,
      orderIndex: q.orderIndex,
    }));

    return {
      attempt,
      assessment: {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        instructions: assessment.instructions,
        durationMinutes: assessment.durationMinutes,
        passingScore: assessment.passingScore,
        difficulty: assessment.difficulty,
        category: assessment.category,
        competencies: assessment.competencies,
        questions: sanitizedQuestions,
      },
    };
  }

  async submitAttempt(attemptId: string, candidateId: string, dto: SubmitAttemptDto) {
    const attempt = await this.attemptRepo.findOne({
      where: { id: attemptId },
      relations: ['assessment', 'assessment.questions', 'assessment.category'],
    });
    if (!attempt) {
      throw new NotFoundException('Assessment attempt not found');
    }
    if (attempt.candidateId !== candidateId) {
      throw new ForbiddenException('You cannot submit another user attempt');
    }
    if (attempt.status === AttemptStatus.GRADED) {
      throw new BadRequestException('This attempt has already been submitted and graded');
    }

    const questions = attempt.assessment.questions || [];
    const answerMap = new Map(dto.answers.map((a) => [a.questionId, a]));

    let totalScore = 0;
    let maxScore = 0;
    const savedAnswers: AttemptAnswer[] = [];

    for (const q of questions) {
      maxScore += q.points;
      const submitted = answerMap.get(q.id);
      let isCorrect = false;
      let earnedPoints = 0;
      let aiFeedback: Record<string, any> | undefined;

      if (q.type === QuestionType.MCQ) {
        const chosen = (submitted?.selectedOption || '').trim();
        isCorrect = chosen.length > 0 && chosen.toLowerCase() === q.correctAnswer.trim().toLowerCase();
        earnedPoints = isCorrect ? q.points : 0;
      } else {
        const text = (submitted?.textResponse || '').trim();
        const evaluation = await this.aiClient.evaluateResponse({
          question_prompt: q.prompt,
          reference_answer: q.correctAnswer,
          rubric_keywords: q.rubricKeywords || [],
          candidate_response: text,
          max_points: q.points,
        });
        earnedPoints = evaluation.earned_points;
        isCorrect = evaluation.percentage >= 60;
        aiFeedback = evaluation;
      }

      totalScore += earnedPoints;
      savedAnswers.push(
        this.answerRepo.create({
          attemptId: attempt.id,
          questionId: q.id,
          selectedOption: submitted?.selectedOption,
          textResponse: submitted?.textResponse,
          isCorrect,
          earnedPoints,
          aiFeedback,
        }),
      );
    }

    await this.answerRepo.save(savedAnswers);

    const percentage = maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(2)) : 0;
    const passed = percentage >= attempt.assessment.passingScore;
    const now = new Date();

    attempt.score = Number(totalScore.toFixed(2));
    attempt.maxScore = maxScore;
    attempt.percentage = percentage;
    attempt.passed = passed;
    attempt.status = AttemptStatus.GRADED;
    attempt.submittedAt = now;

    // Update Candidate Competency Profile via AI Service
    const profile = await this.profileRepo.findOne({ where: { userId: candidateId } });
    const allAttempts = await this.attemptRepo.find({
      where: { candidateId, status: AttemptStatus.GRADED },
      relations: ['assessment', 'assessment.category'],
    });
    const combinedAttempts = [
      ...allAttempts.filter((a) => a.id !== attempt.id),
      attempt,
    ];

    const durationMs = Math.max(attempt.assessment.durationMinutes * 60 * 1000, 60_000);
    const aiProfile = await this.aiClient.assessCompetency({
      attempts: combinedAttempts.map((a) => {
        const elapsed = a.submittedAt
          ? Math.max(10_000, new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime())
          : durationMs * 0.7;
        return {
          category: a.assessment?.category?.name || 'General',
          score_percentage: a.percentage,
          difficulty: a.assessment?.difficulty || 'INTERMEDIATE',
          time_spent_ratio: Math.min(Math.max(elapsed / durationMs, 0.1), 1.5),
        };
      }),
      skills_count: profile?.skills?.length ?? 0,
      experience_years: profile?.experienceYears ?? 0,
    });

    attempt.aiAnalysis = aiProfile;
    await this.attemptRepo.save(attempt);

    if (profile) {
      profile.readinessScore = aiProfile.readiness_score;
      profile.competencyLevel = aiProfile.competency_level;
      await this.profileRepo.save(profile);
    }

    let issuedCertificate: Certificate | null = null;
    if (passed) {
      const existingCert = await this.certRepo.findOne({ where: { attemptId: attempt.id } });
      if (!existingCert) {
        const code = `SA-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;
        const tier = percentage >= 90 ? 'DISTINCTION' : percentage >= 80 ? 'MERIT' : 'CERTIFIED';
        issuedCertificate = await this.certRepo.save(
          this.certRepo.create({
            certificateCode: code,
            title: `${attempt.assessment.title} Certification`,
            candidateId,
            assessmentId: attempt.assessmentId,
            attemptId: attempt.id,
            scorePercentage: percentage,
            competencyTier: tier,
          }),
        );
        await this.auditService.log({
          actorId: candidateId,
          action: 'CERTIFICATE_ISSUED',
          entityType: 'Certificate',
          entityId: issuedCertificate.id,
          metadata: { certificateCode: issuedCertificate.certificateCode, score: percentage },
        });
      }
    }

    await this.auditService.log({
      actorId: candidateId,
      action: 'ASSESSMENT_SUBMITTED',
      entityType: 'AssessmentAttempt',
      entityId: attempt.id,
      metadata: { assessmentId: attempt.assessmentId, percentage, passed },
    });

    const assignment = await this.assignmentRepo.findOne({
      where: { assessmentId: attempt.assessmentId, candidateId },
    });
    if (assignment) {
      assignment.status = AssignmentStatus.COMPLETED;
      assignment.completedAt = now;
      await this.assignmentRepo.save(assignment);
    }

    return {
      attempt: await this.getAttemptDetail(attempt.id, candidateId, UserRole.CANDIDATE),
      certificate: issuedCertificate,
    };
  }

  findMine(candidateId: string) {
    return this.attemptRepo.find({
      where: { candidateId },
      relations: ['assessment', 'assessment.category'],
      order: { startedAt: 'DESC' },
    });
  }

  async getAttemptDetail(attemptId: string, userId: string, userRole: string) {
    const attempt = await this.attemptRepo.findOne({
      where: { id: attemptId },
      relations: ['assessment', 'assessment.category', 'answers', 'answers.question', 'candidate'],
    });
    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }
    if (userRole === UserRole.CANDIDATE && attempt.candidateId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    const certificate = await this.certRepo.findOne({ where: { attemptId: attempt.id } });
    return { ...attempt, certificate };
  }
}
