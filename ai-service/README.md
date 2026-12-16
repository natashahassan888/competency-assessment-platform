# SkillAssess AI — Python FastAPI & Sentence Transformers Microservice

Provides local, zero-paid-API AI capabilities for SkillAssess AI:
- `POST /api/v1/competency-match` — Semantic competency matching & gap analysis using `all-MiniLM-L6-v2` embeddings and cosine similarity
- `POST /api/v1/recommend-assessments` — Content-based assessment ranking matched to candidate competency gaps
- `POST /api/v1/evaluate-response` — Semantic similarity (`all-MiniLM-L6-v2`) + rubric keyword short-answer evaluation
- `POST /api/v1/assess-competency` — Scikit-learn `RandomForestClassifier` & `Ridge` assessment readiness profiling

## Setup & Run

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Tests

```powershell
pytest -v
```
