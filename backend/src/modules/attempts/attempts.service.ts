import { checkSQL } from './sql';
import { User, AuditLog, Question } from '../../database/entities';
import { LessThan, EntityManager } from 'typeorm';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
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
    // Two tabs must resume the same attempt.
    return this.attemptRepo.manager.transaction(async (manager) => {
      await manager.findOneOrFail(User, {
        where: { id: candidateId },
        lock: { mode: 'pessimistic_write' },
      });
      const attempts = manager.getRepository(AssessmentAttempt);
      const assignments = manager.getRepository(AssessmentAssignment);
      const assessment = await this.assessmentRepo.findOne({
        where: { id: assessmentId },
        relations: ['questions', 'category', 'competencies'],
        order: { questions: { orderIndex: 'ASC' } },
      });
      if (!assessment || !assessment.isPublished) {
        throw new NotFoundException('Published assessment not found');
      }

      const assignment = await assignments.findOne({
        where: { assessmentId, candidateId },
      });
      if (!assessment.questions?.length) throw new BadRequestException('Empty test');
      const previous = await attempts.findBy({ assessmentId, candidateId });
      if (previous.some((a) => a.status === AttemptStatus.REVIEW))
        throw new BadRequestException('Waiting for review');
      if (assignment?.dueDate && +assignment.dueDate <= Date.now())
        throw new BadRequestException('Deadline passed');
      if (previous.filter((a) => a.status === AttemptStatus.GRADED).length >= assessment.attemptLimit)
        throw new BadRequestException('Attempt limit reached');
      if (assignment && assignment.status === AssignmentStatus.ASSIGNED) {
        assignment.status = AssignmentStatus.IN_PROGRESS;
        await assignments.save(assignment);
      }

      const existingInProgress = await attempts.findOne({
        where: { assessmentId, candidateId, status: AttemptStatus.IN_PROGRESS },
      });

      const attempt =
        existingInProgress ??
        (await attempts.save(
          attempts.create({
            assessmentId,
            candidateId,
            status: AttemptStatus.IN_PROGRESS,
            deadline: new Date(
              Math.min(
                assignment?.dueDate?.getTime() ?? Infinity,
                Date.now() + assessment.durationMinutes * 60000,
              ),
            ),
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
    });
  }
  // Submit the last saved work even when the browser is closed.
  onApplicationBootstrap() {
    const timer = setInterval(async () => {
      try {
        const rows = await this.attemptRepo.find({
          where: { status: AttemptStatus.IN_PROGRESS, deadline: LessThan(new Date()) },
          take: 20,
        });
        for (const a of rows) await this.submitAttempt(a.id, a.candidateId, { answers: [] });
      } catch (e) {
        console.warn('Expiry check will retry');
      }
    }, 30000);
    timer.unref();
  }

  // Hold the row lock until the whole change succeeds.
  async submitAttempt(id: string, candidateId: string, dto: SubmitAttemptDto, draft = false) {
    return this.attemptRepo.manager.transaction(async (m) => {
      const a = await m.findOne(AssessmentAttempt, {
        where: { id, candidateId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!a || a.status !== AttemptStatus.IN_PROGRESS) throw new BadRequestException('Session closed');
      const exam = await m.findOneByOrFail(Assessment, { id: a.assessmentId });
      const deadline = a.deadline?.getTime() ?? +a.startedAt + exam.durationMinutes * 60000;
      if (Date.now() < deadline) a.draft = dto.answers;
      else if (draft) throw new BadRequestException('Time expired');
      if (draft) {
        await m.save(a);
        return { saved: true };
      }
      const questions = await m.findBy(Question, { assessmentId: exam.id });
      let human = false;
      a.submittedAt = new Date();
      a.maxScore = questions.reduce((s, q) => s + q.points, 0);
      if (!a.maxScore) throw new BadRequestException('No questions');
      a.answers = [];
      for (const q of questions) {
        const input = a.draft.find((x) => x.questionId === q.id) || {};
        const answer = m.create(AttemptAnswer, {
          questionId: q.id,
          attemptId: id,
          selectedOption: input.selectedOption,
          textResponse: input.textResponse,
        });
        answer.question = q;
        if (q.type === QuestionType.MCQ)
          answer.isCorrect =
            !!input.selectedOption && input.selectedOption.trim() === q.correctAnswer.trim();
        else if (q.type === QuestionType.SQL)
          answer.isCorrect = await checkSQL(input.textResponse || '');
        else {
          human = true;
          // Suggestions are optional. A reviewer always sets written marks.
          try {
            answer.aiFeedback = await this.aiClient.evaluateResponse({
              question_prompt: q.prompt,
              reference_answer: q.correctAnswer,
              rubric_keywords: q.rubricKeywords,
              candidate_response: input.textResponse || '',
              max_points: q.points,
            });
          } catch {
            answer.aiFeedback = { feedback: 'Manual review required' };
          }
        }
        answer.earnedPoints = answer.isCorrect ? q.points : 0;
        a.answers.push(answer);
      }
      a.draft = [];
      await m.save(a.answers);
      if (human) {
        a.status = AttemptStatus.REVIEW;
        await m.save(a);
        await m.save(AuditLog, {
          actorId: candidateId,
          entityType: 'AssessmentAttempt',
          entityId: id,
          action: 'REVIEW_REQUESTED',
        });
        return { attempt: { id, status: a.status }, certificate: null };
      }
      return this.finish(m, a, exam, candidateId);
    });
  }

  // Written marks are limited to the creator or an administrator.
  queue(uid: string, role: string) {
    return this.attemptRepo.find({
      where: {
        status: AttemptStatus.REVIEW,
        ...(role === 'ADMIN' ? {} : { assessment: { createdById: uid } }),
      },
      relations: ['candidate', 'assessment', 'answers', 'answers.question'],
    });
  }
  async review(id: string, uid: string, role: string, b: any) {
    return this.attemptRepo.manager.transaction(async (m) => {
      const a = await m.findOne(AssessmentAttempt, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!a || a.status !== AttemptStatus.REVIEW) throw new BadRequestException('Already closed');
      const exam = await m.findOneByOrFail(Assessment, { id: a.assessmentId });
      if (role !== 'ADMIN' && exam.createdById !== uid) throw new ForbiddenException();
      a.answers = await m.find(AttemptAnswer, { where: { attemptId: id }, relations: ['question'] });
      for (const answer of a.answers) {
        if (['MCQ', 'SQL'].includes(answer.question.type)) continue;
        const mark = b.marks?.[answer.id];
        const max = answer.question.points;
        if (
          !Number.isFinite(mark) ||
          mark < 0 ||
          mark > max ||
          typeof b.feedback !== 'string' ||
          !b.feedback.trim()
        )
          throw new BadRequestException('Enter marks and feedback');
        answer.earnedPoints = mark;
        answer.isCorrect = mark >= max * 0.6;
        answer.aiFeedback = { feedback: b.feedback.slice(0, 1500), reviewed: true };
      }
      await m.save(a.answers);
      return this.finish(m, a, exam, uid);
    });
  }

  // Commit results, the profile, assignment and optional award together.
  private async finish(m: EntityManager, a: AssessmentAttempt, exam: Assessment, actorId: string) {
    a.score = a.answers!.reduce((s, x) => s + x.earnedPoints, 0);
    a.percentage = +((100 * a.score) / a.maxScore).toFixed(2);
    a.passed = a.percentage >= exam.passingScore;
    a.status = AttemptStatus.GRADED;
    const candidateId = a.candidateId;
    const previous = await m.findBy(AssessmentAttempt, { candidateId, status: AttemptStatus.GRADED });
    const mean = +(
      [...previous, a].reduce((s, x) => s + x.percentage, 0) /
      (previous.length + 1)
    ).toFixed(2);
    const level =
      mean >= 90 ? 'EXPERT' : mean >= 80 ? 'ADVANCED' : mean >= 60 ? 'INTERMEDIATE' : 'FOUNDATIONAL';
    a.aiAnalysis = {
      readiness_score: mean,
      competency_level: level,
      summary: 'Mean of graded attempts',
      strengths: [],
      growth_areas: [],
    };
    await m.save(a);
    await m.update(
      CandidateProfile,
      { userId: candidateId },
      { readinessScore: mean, competencyLevel: level },
    );
    await m.update(
      AssessmentAssignment,
      { candidateId, assessmentId: exam.id },
      { status: AssignmentStatus.COMPLETED, completedAt: new Date() },
    );
    let certificate: Certificate | null = null;
    if (a.passed && exam.certify) {
      certificate = await m.save(
        m.create(Certificate, {
          candidateId,
          assessmentId: exam.id,
          attemptId: a.id,
          certificateCode: 'SA-' + uuidv4().toUpperCase(),
          title: exam.title + ' Certification',
          scorePercentage: a.percentage,
          competencyTier:
            a.percentage >= 90 ? 'DISTINCTION' : a.percentage >= 80 ? 'MERIT' : 'CERTIFIED',
        }),
      );
    }
    await m.save(AuditLog, {
      actorId,
      action: 'ASSESSMENT_GRADED',
      entityType: 'AssessmentAttempt',
      entityId: a.id,
      metadata: { score: a.percentage, certificate: certificate?.id },
    });
    return { attempt: await this.getAttemptDetail(a.id, candidateId, 'CANDIDATE', m), certificate };
  }

  findMine(candidateId: string) {
    return this.attemptRepo.find({
      where: { candidateId },
      relations: ['assessment', 'assessment.category'],
      order: { startedAt: 'DESC' },
    });
  }

  // Do not return answer keys to learners.
  async getAttemptDetail(id: string, uid: string, role: string, m = this.attemptRepo.manager) {
    const a = await m.findOne(AssessmentAttempt, {
      where: { id },
      relations: ['assessment', 'assessment.category', 'answers', 'answers.question', 'candidate'],
    });
    if (!a) throw new NotFoundException();
    if (role === 'RECRUITER' && a.assessment.createdById !== uid) throw new ForbiddenException();
    if (role === 'CANDIDATE') {
      if (a.candidateId !== uid) throw new ForbiddenException();
      for (const x of a.answers!) {
        x.question.correctAnswer = '';
        x.question.rubricKeywords = [];
        if (a.status === AttemptStatus.REVIEW) x.aiFeedback = undefined;
      }
    }
    return { ...a, certificate: await m.findOneBy(Certificate, { attemptId: id }) };
  }
}
