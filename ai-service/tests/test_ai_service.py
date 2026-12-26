from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["embedding_model"] in ("all-MiniLM-L6-v2","TF-IDF")
        assert body["models_loaded"] is True


def test_semantic_competency_match_and_recommendations():
    with TestClient(app) as client:
        match_res = client.post(
            "/api/v1/competency-match",
            json={
                "candidate_skills": ["NestJS", "PostgreSQL", "TypeORM", "JWT"],
                "candidate_experience": "Built REST APIs with NestJS guards and relational PostgreSQL schemas.",
                "candidate_evidence": [
                    {
                        "label": "API Security Evidence",
                        "text": "Implemented JWT authentication and RBAC guards in NestJS.",
                    }
                ],
                "competencies": [
                    {
                        "id": "comp-1",
                        "name": "API Security & Backend Architecture",
                        "description": "Designing NestJS REST APIs with JWT authentication and RBAC.",
                        "category": "Backend",
                        "required_skills": ["NestJS", "JWT", "RBAC"],
                    },
                    {
                        "id": "comp-2",
                        "name": "Semantic NLP & Applied Machine Learning",
                        "description": "Training neural networks and transformer embeddings with Python and PyTorch.",
                        "category": "Applied AI",
                        "required_skills": ["Python", "Sentence Transformers", "PyTorch"],
                    },
                ],
            },
        )
        assert match_res.status_code == 200
        data = match_res.json()
        assert data["model_name"] in ("all-MiniLM-L6-v2","TF-IDF")
        all_items = data["matched_competencies"] + data["competency_gaps"]
        comp1 = next(i for i in all_items if i["competency_id"] == "comp-1")
        comp2 = next(i for i in all_items if i["competency_id"] == "comp-2")
        assert comp1["similarity_score"] > comp2["similarity_score"]

        rec_res = client.post(
            "/api/v1/recommend-assessments",
            json={
                "competency_gaps": [
                    {
                        "id": "comp-2",
                        "name": "Semantic NLP & Applied Machine Learning",
                        "description": "Sentence Transformers embeddings and FastAPI ML pipelines.",
                        "gap_score": 70.0,
                    }
                ],
                "candidate_skills": ["NestJS", "PostgreSQL"],
                "available_assessments": [
                    {
                        "id": "ass-ai",
                        "title": "Applied Machine Learning & FastAPI",
                        "description": "Sentence Transformers embeddings and Scikit-learn pipelines.",
                        "difficulty": "INTERMEDIATE",
                        "competency_ids": ["comp-2"],
                        "competency_names": ["Semantic NLP & Applied Machine Learning"],
                        "tags": ["Python", "FastAPI"],
                        "is_assigned": False,
                    },
                    {
                        "id": "ass-css",
                        "title": "CSS Grid Layout Basics",
                        "description": "Responsive styling with CSS grids.",
                        "difficulty": "BEGINNER",
                        "competency_ids": [],
                        "competency_names": ["Frontend Styling"],
                        "tags": ["CSS"],
                        "is_assigned": False,
                    },
                ],
                "limit": 2,
            },
        )
        assert rec_res.status_code == 200
        recs = rec_res.json()["recommendations"]
        assert recs[0]["assessment_id"] == "ass-ai"


def test_evaluate_short_answer_and_competency_profile():
    with TestClient(app) as client:
        eval_res = client.post(
            "/api/v1/evaluate-response",
            json={
                "question_prompt": "Explain why database indexing improves query performance.",
                "reference_answer": "Indexes use B-tree structures to avoid full table scans and speed up lookups.",
                "rubric_keywords": ["index", "B-tree", "table scan", "lookup"],
                "candidate_response": "An index builds a B-tree structure so PostgreSQL avoids a full table scan during lookup queries.",
                "max_points": 10.0,
            },
        )
        assert eval_res.status_code == 200
        assert eval_res.json()["earned_points"] >= 7.0

        comp_res = client.post(
            "/api/v1/assess-competency",
            json={
                "attempts": [
                    {"category": "Backend", "score_percentage": 88.0, "difficulty": "ADVANCED", "time_spent_ratio": 0.72}
                ],
                "skills_count": 6,
                "experience_years": 2.0,
            },
        )
        assert comp_res.status_code == 200
        assert comp_res.json()["competency_level"] in ("FOUNDATIONAL", "INTERMEDIATE", "ADVANCED", "EXPERT")


def test_search_costs():
    from app.services.planner import plan
    assert plan("BFS",False)["hours"] == 12
    for method in ["UCS","A*"]:
        assert plan(method,False)["hours"] == 8
        assert plan(method,True)["hours"] == 6
