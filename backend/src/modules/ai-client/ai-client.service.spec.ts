import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiClientService } from './ai-client.service';

describe('AiClientService', () => {
  it('throws ServiceUnavailableException when Python AI service is unreachable for semantic matching', async () => {
    const mockConfig = {
      get: (_key: string, defaultVal: string) => 'http://127.0.0.1:59999',
    } as unknown as ConfigService;

    const service = new AiClientService(mockConfig);
    await expect(
      service.matchCompetencies({
        candidate_skills: ['TypeScript', 'NestJS'],
        candidate_experience: 'Backend engineer',
        candidate_evidence: [],
        competencies: [
          {
            id: 'c-1',
            name: 'Backend Architecture',
            description: 'Build NestJS APIs',
            category: 'Backend',
            required_skills: ['NestJS'],
          },
        ],
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('uses objective rubric keyword check when AI semantic scorer is offline', async () => {
    const mockConfig = {
      get: (_key: string, defaultVal: string) => 'http://127.0.0.1:59999',
    } as unknown as ConfigService;

    const service = new AiClientService(mockConfig);
    const result = await service.evaluateResponse({
      question_prompt: 'Explain B-tree index',
      reference_answer: 'B-tree speeds up lookup queries',
      rubric_keywords: ['B-tree', 'lookup'],
      candidate_response: 'A B-tree speeds up lookup operations in PostgreSQL.',
      max_points: 10,
    });

    expect(result.earned_points).toBe(10);
    expect(result.matched_keywords).toEqual(['B-tree', 'lookup']);
  });
});
