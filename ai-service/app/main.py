import os,json,joblib
from app.services.embedding_engine import LocalMatcher
from app.services.planner import plan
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
    embedding_engine = EmbeddingEngine() if os.getenv("MATCH_ENGINE")=="minilm" else LocalMatcher()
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
        embedding_engine = EmbeddingEngine() if os.getenv("MATCH_ENGINE")=="minilm" else LocalMatcher()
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
        "embedding_model": _get_embedding_engine().model_name,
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

# Load the locally trained model once. No applicant records enter training.
from functools import lru_cache
@lru_cache
def classifier():
    return joblib.load('family.joblib')

@app.post('/api/v1/study')
def study(data: dict):
    title = str(data.get('title',''))[:160]
    model=classifier()
    known=model[0].transform([title]).nnz
    family=model.predict([title])[0] if known else 'Insufficient vocabulary'
    return dict(family=family, metrics=json.load(open('metrics.json')),
                plans={m:plan(m,data.get('basics')) for m in ['BFS','UCS','A*']})

@app.post('/api/v1/resume')
def resume(data:dict):
    # Read documents in memory. Keep extracted text editable.
    import base64,io,re,zipfile
    raw=base64.b64decode(data['content'],validate=True)
    if raw.startswith(b'%PDF'):
        import pymupdf
        with pymupdf.open(stream=raw,filetype='pdf') as doc:
            text=' '.join(doc[i].get_text() for i in range(min(len(doc),10)))
    else:
        from docx import Document
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            if sum(x.file_size for x in z.infolist())>12_000_000:
                raise ValueError('Document too large')
        text=' '.join(p.text for p in Document(io.BytesIO(raw)).paragraphs)
    skills=['React','TypeScript','JavaScript','SQL','Python','Power BI','NestJS','PostgreSQL','Excel','Java','Docker','CSS','HTML']
    return dict(text=text[:10000],skills=[s for s in skills if re.search(r'\b'+re.escape(s)+r'\b',text,re.I)])
