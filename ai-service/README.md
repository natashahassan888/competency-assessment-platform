# SkillAssess AI

Run in this folder with Python 3.12. On Windows use PowerShell.

    py -3.12 -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    .venv\Scripts\python train.py
    .venv\Scripts\python -m pytest -q
    .venv\Scripts\python -m uvicorn app.main:app --port 8000

Open http://localhost:8000/docs and try POST /api/v1/study with {"title":"Software developer","basics":false}. On Linux use python3.12 and .venv/bin/python.

train.py compares five classifiers using grouped O*NET titles. See data/README.md for attribution and metrics.json for the split, validation scores and test matrix. Only load a family.joblib you trained yourself. This model labels titles, never people. The search planner compares three routes through a fixed example graph independently of the predicted label. The recommendation agent ranks published tests by gaps, text similarity and assignments. It uses offline TF-IDF by default. To enable the original MiniLM encoder install requirements-semantic.txt as well and set $env:MATCH_ENGINE="minilm" before startup. The first use downloads weights.

Keep the service on loopback. The local service trusts the Nest gateway. Use fictional documents only. The vocabulary is US English and generalisation to other markets is unknown.
