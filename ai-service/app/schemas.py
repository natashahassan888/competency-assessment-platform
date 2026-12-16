from typing import Literal
from pydantic import BaseModel, Field


class EvidenceItem(BaseModel):
    label: str
    text: str


class CompetencyInput(BaseModel):
    id: str
    name: str
    description: str
    category: str = "General"
    required_skills: list[str] = Field(default_factory=list)


class CompetencyMatchRequest(BaseModel):
    candidate_skills: list[str] = Field(default_factory=list)
    candidate_experience: str = ""
    candidate_evidence: list[EvidenceItem] = Field(default_factory=list)
    competencies: list[CompetencyInput] = Field(default_factory=list)


class MatchedEvidenceItem(BaseModel):
    label: str
    similarity: float


class CompetencyMatchItem(BaseModel):
    competency_id: str
    competency_name: str
    category: str
    similarity_score: float
    status: Literal["STRONG_MATCH", "PARTIAL_MATCH", "GAP"]
    matched_evidence: list[MatchedEvidenceItem]
    missing_requirements: list[str]
    explanation: str


class CompetencyMatchResponse(BaseModel):
    model_name: str
    overall_alignment_score: float
    matched_competencies: list[CompetencyMatchItem]
    competency_gaps: list[CompetencyMatchItem]
    summary: str


class CompetencyGapInput(BaseModel):
    id: str
    name: str
    description: str = ""
    gap_score: float = Field(default=50.0, ge=0.0, le=100.0)


class AssessmentCandidateInput(BaseModel):
    id: str
    title: str
    description: str = ""
    difficulty: Literal["BEGINNER", "INTERMEDIATE", "ADVANCED"] = "INTERMEDIATE"
    competency_ids: list[str] = Field(default_factory=list)
    competency_names: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    is_assigned: bool = False


class RecommendAssessmentsRequest(BaseModel):
    competency_gaps: list[CompetencyGapInput] = Field(default_factory=list)
    candidate_skills: list[str] = Field(default_factory=list)
    available_assessments: list[AssessmentCandidateInput] = Field(default_factory=list)
    limit: int = Field(default=5, ge=1, le=20)


class AssessmentRecommendationItem(BaseModel):
    assessment_id: str
    title: str
    relevance_score: float
    matched_gaps: list[str]
    reason: str


class RecommendAssessmentsResponse(BaseModel):
    model_name: str
    recommendations: list[AssessmentRecommendationItem]


class MatchRequest(BaseModel):
    candidate_skills: list[str] = Field(default_factory=list)
    candidate_resume_text: str = ""
    candidate_experience_years: float = Field(default=0.0, ge=0.0)
    candidate_competency_score: float = Field(default=0.0, ge=0.0, le=100.0)
    job_title: str = ""
    job_description: str = ""
    job_required_skills: list[str] = Field(default_factory=list)
    job_min_experience_years: float = Field(default=0.0, ge=0.0)
    job_min_competency_score: float = Field(default=0.0, ge=0.0, le=100.0)


class MatchResponse(BaseModel):
    match_score: float
    skill_overlap_score: float
    semantic_similarity_score: float
    experience_alignment_score: float
    competency_alignment_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    recommendation_tier: Literal["STRONG_MATCH", "GOOD_MATCH", "MODERATE_MATCH", "LOW_MATCH"]
    explanation: str


class EvaluateResponseRequest(BaseModel):
    question_prompt: str
    reference_answer: str = ""
    rubric_keywords: list[str] = Field(default_factory=list)
    candidate_response: str
    max_points: float = Field(default=10.0, gt=0.0)


class EvaluateResponseResponse(BaseModel):
    earned_points: float
    max_points: float
    percentage: float
    semantic_similarity: float
    keyword_coverage: float
    matched_keywords: list[str]
    missing_keywords: list[str]
    feedback: str


class AttemptMetric(BaseModel):
    category: str
    score_percentage: float = Field(ge=0.0, le=100.0)
    difficulty: Literal["BEGINNER", "INTERMEDIATE", "ADVANCED"] = "INTERMEDIATE"
    time_spent_ratio: float = Field(default=0.75, ge=0.05, le=2.0)


class CompetencyAssessmentRequest(BaseModel):
    attempts: list[AttemptMetric] = Field(default_factory=list)
    skills_count: int = Field(default=0, ge=0)
    experience_years: float = Field(default=0.0, ge=0.0)


class CompetencyAssessmentResponse(BaseModel):
    competency_level: Literal["FOUNDATIONAL", "INTERMEDIATE", "ADVANCED", "EXPERT"]
    confidence: float
    readiness_score: float
    percentile_estimate: int
    strengths: list[str]
    growth_areas: list[str]
    summary: str
