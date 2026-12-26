from __future__ import annotations

import re
from app.schemas import EvaluateResponseRequest, EvaluateResponseResponse
from app.services.embedding_engine import EmbeddingEngine


def evaluate_text_response(
    payload: EvaluateResponseRequest,
    engine: EmbeddingEngine | None = None,
) -> EvaluateResponseResponse:
    response_text = payload.candidate_response.strip()
    if not response_text:
        return EvaluateResponseResponse(
            earned_points=0.0,
            max_points=payload.max_points,
            percentage=0.0,
            semantic_similarity=0.0,
            keyword_coverage=0.0,
            matched_keywords=[],
            missing_keywords=payload.rubric_keywords,
            feedback="No response was submitted.",
        )

    lowered = response_text.lower()
    matched_kw: list[str] = []
    missing_kw: list[str] = []

    for kw in payload.rubric_keywords:
        cleaned = kw.strip()
        if not cleaned:
            continue
        if re.search(rf"\b{re.escape(cleaned.lower())}\b", lowered) or cleaned.lower() in lowered:
            matched_kw.append(cleaned)
        else:
            missing_kw.append(cleaned)

    keyword_coverage = (
        len(matched_kw) / len(payload.rubric_keywords)
        if payload.rubric_keywords
        else (0.7 if len(response_text.split()) >= 12 else 0.4)
    )

    reference_corpus = " ".join([payload.reference_answer, *payload.rubric_keywords]).strip() or payload.question_prompt
    semantic_similarity = 0.0
    if engine is not None and reference_corpus:
        # Unify common plural endings for lexical comparison.
        if engine.model_name == "TF-IDF":
            def singular(text):
                return re.sub(r"([a-z]{4,})s\b", r"\1", text.lower().replace("indexes", "index"))
            reference_corpus = singular(reference_corpus)
            response_text = singular(response_text)
        raw_sim = max(0.0, float(engine.cosine_similarity_matrix([reference_corpus], [response_text])[0][0]))
        semantic_similarity = min(raw_sim, 1.0)

    depth_bonus = min(len(response_text.split()) / 25.0, 1.0)
    combined_ratio = min(max(0.50 * keyword_coverage + 0.40 * semantic_similarity + 0.10 * depth_bonus, 0.0), 1.0)
    percentage = round(combined_ratio * 100.0, 2)
    earned_points = round(combined_ratio * payload.max_points, 2)

    if percentage >= 80:
        quality = "Strong technical response aligned with rubric concepts."
    elif percentage >= 55:
        quality = "Moderate response covering part of the expected concepts."
    else:
        quality = "Incomplete response; key technical concepts from the rubric were missed."

    feedback = (
        f"{quality} Missing concepts: {', '.join(missing_kw[:5])}."
        if missing_kw
        else quality
    )

    return EvaluateResponseResponse(
        earned_points=earned_points,
        max_points=payload.max_points,
        percentage=percentage,
        semantic_similarity=round(semantic_similarity * 100.0, 2),
        keyword_coverage=round(keyword_coverage * 100.0, 2),
        matched_keywords=matched_kw,
        missing_keywords=missing_kw,
        feedback=feedback,
    )
