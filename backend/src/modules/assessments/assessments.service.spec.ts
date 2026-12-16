import { UserRole } from '../../database/entities';
import { AssessmentsService } from './assessments.service';

describe('AssessmentsService', () => {
  it('strips correct answers and rubric keywords when a candidate views an assessment', async () => {
    const assessmentRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'a-1',
        title: 'Backend Test',
        isPublished: true,
        createdById: 'rec-1',
        questions: [
          {
            id: 'q-1',
            prompt: 'What is a B-tree?',
            correctAnswer: 'Balanced tree index',
            rubricKeywords: ['balanced', 'index'],
          },
        ],
      }),
    };
    const emptyRepo = {};
    const auditService = { log: jest.fn() };

    const service = new AssessmentsService(
      assessmentRepo as any,
      emptyRepo as any,
      emptyRepo as any,
      emptyRepo as any,
      emptyRepo as any,
      emptyRepo as any,
      auditService as any,
    );

    const res = await service.findOne('a-1', UserRole.CANDIDATE, 'cand-1');
    expect(res.questions?.[0].correctAnswer).toBe('');
    expect(res.questions?.[0].rubricKeywords).toEqual([]);
  });
});
