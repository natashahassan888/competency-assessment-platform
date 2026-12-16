from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.schemas import (
    CompetencyAssessmentRequest,
    CompetencyAssessmentResponse,
    CompetencyMatchRequest,
    CompetencyMatchResponse,
    EvaluateResponseRequest,
    EvaluateResponseResponse,
    MatchRequest,
    MatchResponse,
    RecommendAssessmentsRequest,
    RecommendAssessmentsResponse,
)
from app.services.competency_model import CompetencyModelService
from app.services.embedding_engine import EmbeddingEngine
from app.services.grading import evaluate_text_response
from app.services.matching import (
    compute_candidate_job_match,
    compute_semantic_competency_match,
    recommend_assessments_from_gaps,
)

settings = get_settings()
competency_service: CompetencyModelService | None = None
embedding_engine: EmbeddingEngine | None = None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global competency_service, embedding_engine
    embedding_engine = EmbeddingEngine()
    competency_service = CompetencyModelService()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.1.0",
    description="Sentence Transformers (all-MiniLM-L6-v2) and Scikit-learn microservice for SkillAssess AI.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_embedding_engine() -> EmbeddingEngine:
    global embedding_engine
    if embedding_engine is None:
        embedding_engine = EmbeddingEngine()
    return embedding_engine


def _get_competency_service() -> CompetencyModelService:
    global competency_service
    if competency_service is None:
        competency_service = CompetencyModelService()
    return competency_service


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "embedding_model": EmbeddingEngine.MODEL_NAME,
        "models_loaded": embedding_engine is not None and competency_service is not None,
    }


@app.post("/api/v1/competency-match", response_model=CompetencyMatchResponse)
def semantic_competency_match(payload: CompetencyMatchRequest):
    return compute_semantic_competency_match(payload, _get_embedding_engine())


@app.post("/api/v1/recommend-assessments", response_model=RecommendAssessmentsResponse)
def recommend_assessments(payload: RecommendAssessmentsRequest):
    return recommend_assessments_from_gaps(payload, _get_embedding_engine())


@app.post("/api/v1/match", response_model=MatchResponse)
def match_candidate_to_job(payload: MatchRequest):
    return compute_candidate_job_match(payload, _get_embedding_engine())


@app.post("/api/v1/evaluate-response", response_model=EvaluateResponseResponse)
def evaluate_short_answer(payload: EvaluateResponseRequest):
    return evaluate_text_response(payload, _get_embedding_engine())


@app.post("/api/v1/assess-competency", response_model=CompetencyAssessmentResponse)
def assess_competency(payload: CompetencyAssessmentRequest):
    return _get_competency_service().assess(payload)
