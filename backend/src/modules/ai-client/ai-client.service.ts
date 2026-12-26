import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AiCompetencyMatchRequest {
  candidate_skills: string[];
  candidate_experience: string;
  candidate_evidence: Array<{ label: string; text: string }>;
  competencies: Array<{
    id: string;
    name: string;
    description: string;
    category: string;
    required_skills: string[];
  }>;
}

export interface AiCompetencyMatchItem {
  competency_id: string;
  competency_name: string;
  category: string;
  similarity_score: number;
  status: 'STRONG_MATCH' | 'PARTIAL_MATCH' | 'GAP';
  matched_evidence: Array<{ label: string; similarity: number }>;
  missing_requirements: string[];
  explanation: string;
}

export interface AiCompetencyMatchResponse {
  model_name: string;
  overall_alignment_score: number;
  matched_competencies: AiCompetencyMatchItem[];
  competency_gaps: AiCompetencyMatchItem[];
  summary: string;
}

export interface AiRecommendAssessmentsRequest {
  competency_gaps: Array<{
    id: string;
    name: string;
    description: string;
    gap_score: number;
  }>;
  candidate_skills: string[];
  available_assessments: Array<{
    id: string;
    title: string;
    description: string;
    difficulty: string;
    competency_ids: string[];
    competency_names: string[];
    tags: string[];
    is_assigned: boolean;
  }>;
  limit: number;
}

export interface AiRecommendAssessmentsResponse {
  model_name: string;
  recommendations: Array<{
    assessment_id: string;
    title: string;
    relevance_score: number;
    matched_gaps: string[];
    reason: string;
  }>;
}

export interface AiMatchRequest {
  candidate_skills: string[];
  candidate_resume_text: string;
  candidate_experience_years: number;
  candidate_competency_score: number;
  job_title: string;
  job_description: string;
  job_required_skills: string[];
  job_min_experience_years: number;
  job_min_competency_score: number;
}

export interface AiMatchResponse {
  match_score: number;
  skill_overlap_score: number;
  semantic_similarity_score: number;
  experience_alignment_score: number;
  competency_alignment_score: number;
  matched_skills: string[];
  missing_skills: string[];
  recommendation_tier: string;
  explanation: string;
}

export interface AiEvaluateResponseRequest {
  question_prompt: string;
  reference_answer: string;
  rubric_keywords: string[];
  candidate_response: string;
  max_points: number;
}

export interface AiEvaluateResponseResponse {
  earned_points: number;
  max_points: number;
  percentage: number;
  semantic_similarity: number;
  keyword_coverage: number;
  matched_keywords: string[];
  missing_keywords: string[];
  feedback: string;
}

export interface AiCompetencyAssessmentRequest {
  attempts: Array<{
    category: string;
    score_percentage: number;
    difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    time_spent_ratio: number;
  }>;
  skills_count: number;
  experience_years: number;
}

export interface AiCompetencyAssessmentResponse {
  competency_level: string;
  confidence: number;
  readiness_score: number;
  percentile_estimate: number;
  strengths: string[];
  growth_areas: string[];
  summary: string;
}

@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
  }

  private async postJson<TReq, TRes>(path: string, body: TReq): Promise<TRes | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        this.logger.warn(`AI Service ${path} returned status ${res.status}`);
        return null;
      }
      return (await res.json()) as TRes;
    } catch (err) {
      this.logger.warn(`AI Service unavailable (${path}): ${(err as Error).message}`);
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  async matchCompetencies(payload: AiCompetencyMatchRequest): Promise<AiCompetencyMatchResponse> {
    const remote = await this.postJson<AiCompetencyMatchRequest, AiCompetencyMatchResponse>(
      '/api/v1/competency-match',
      payload,
    );
    if (!remote) {
      throw new ServiceUnavailableException(
        'Python AI service (all-MiniLM-L6-v2) is currently unreachable. Start ai-service on port 8000.',
      );
    }
    return remote;
  }

  async recommendAssessments(
    payload: AiRecommendAssessmentsRequest,
  ): Promise<AiRecommendAssessmentsResponse> {
    const remote = await this.postJson<AiRecommendAssessmentsRequest, AiRecommendAssessmentsResponse>(
      '/api/v1/recommend-assessments',
      payload,
    );
    if (!remote) {
      throw new ServiceUnavailableException(
        'Python AI service (all-MiniLM-L6-v2) is currently unreachable. Start ai-service on port 8000.',
      );
    }
    return remote;
  }

  async matchCandidateToJob(payload: AiMatchRequest): Promise<AiMatchResponse> {
    const remote = await this.postJson<AiMatchRequest, AiMatchResponse>('/api/v1/match', payload);
    if (remote) {
      return remote;
    }
    // An outage must not prevent applications.
    return {
      match_score: 0,
      skill_overlap_score: 0,
      semantic_similarity_score: 0,
      experience_alignment_score: 0,
      competency_alignment_score: 0,
      matched_skills: [],
      missing_skills: [],
      recommendation_tier: 'PENDING',
      explanation: 'Matching unavailable. Review manually.',
    };
  }

  async evaluateResponse(payload: AiEvaluateResponseRequest): Promise<AiEvaluateResponseResponse> {
    const remote = await this.postJson<AiEvaluateResponseRequest, AiEvaluateResponseResponse>(
      '/api/v1/evaluate-response',
      payload,
    );
    if (remote) {
      return remote;
    }

    // Objective rubric keyword check when optional AI text scoring is offline
    const lowered = payload.candidate_response.trim().toLowerCase();
    const matched = payload.rubric_keywords.filter((kw) => lowered.includes(kw.toLowerCase()));
    const missing = payload.rubric_keywords.filter((kw) => !lowered.includes(kw.toLowerCase()));
    const coverage =
      payload.rubric_keywords.length > 0 ? matched.length / payload.rubric_keywords.length : 0;
    const pct = Number((coverage * 100).toFixed(2));
    return {
      earned_points: Number((coverage * payload.max_points).toFixed(2)),
      max_points: payload.max_points,
      percentage: pct,
      semantic_similarity: 0,
      keyword_coverage: pct,
      matched_keywords: matched,
      missing_keywords: missing,
      feedback: 'Scored using objective rubric keyword check (AI semantic scorer offline).',
    };
  }

  async assessCompetency(
    payload: AiCompetencyAssessmentRequest,
  ): Promise<AiCompetencyAssessmentResponse> {
    const remote = await this.postJson<AiCompetencyAssessmentRequest, AiCompetencyAssessmentResponse>(
      '/api/v1/assess-competency',
      payload,
    );
    if (remote) {
      return remote;
    }

    const avg =
      payload.attempts.length > 0
        ? payload.attempts.reduce((sum, a) => sum + a.score_percentage, 0) / payload.attempts.length
        : 0;
    return {
      competency_level: avg >= 80 ? 'ADVANCED' : avg >= 60 ? 'INTERMEDIATE' : 'FOUNDATIONAL',
      confidence: 0,
      readiness_score: Number(avg.toFixed(2)),
      percentile_estimate: 0,
      strengths: [],
      growth_areas: [],
      summary: `Attempt average: ${avg.toFixed(1)}% (Scikit-learn profiler offline).`,
    };
  }
}
