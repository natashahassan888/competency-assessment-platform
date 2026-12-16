from __future__ import annotations

import re
from app.schemas import (
    AssessmentRecommendationItem,
    CompetencyMatchItem,
    CompetencyMatchRequest,
    CompetencyMatchResponse,
    EvidenceItem,
    MatchRequest,
    MatchResponse,
    MatchedEvidenceItem,
    RecommendAssessmentsRequest,
    RecommendAssessmentsResponse,
)
from app.services.embedding_engine import EmbeddingEngine


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def compute_semantic_competency_match(
    payload: CompetencyMatchRequest,
    engine: EmbeddingEngine,
) -> CompetencyMatchResponse:
    if not payload.competencies:
        return CompetencyMatchResponse(
            model_name=engine.model_name,
            overall_alignment_score=0.0,
            matched_competencies=[],
            competency_gaps=[],
            summary="No competencies are defined in the catalog yet.",
        )

    evidence_items: list[EvidenceItem] = list(payload.candidate_evidence)
    if payload.candidate_experience.strip():
        evidence_items.append(
            EvidenceItem(label="Candidate experience summary", text=payload.candidate_experience.strip())
        )
    if not evidence_items and payload.candidate_skills:
        evidence_items = [
            EvidenceItem(label=f"Skill: {s}", text=s) for s in payload.candidate_skills if s.strip()
        ]

    candidate_profile_text = " ".join(
        [*payload.candidate_skills, payload.candidate_experience, *(e.text for e in evidence_items)]
    ).strip()

    comp_texts = [
        f"{c.name}. {c.description}. Required skills: {', '.join(c.required_skills)}".strip()
        for c in payload.competencies
    ]

    if not candidate_profile_text:
        gaps = [
            CompetencyMatchItem(
                competency_id=c.id,
                competency_name=c.name,
                category=c.category,
                similarity_score=0.0,
                status="GAP",
                matched_evidence=[],
                missing_requirements=c.required_skills,
                explanation="No candidate skills or competency evidence added yet.",
            )
            for c in payload.competencies
        ]
        return CompetencyMatchResponse(
            model_name=engine.model_name,
            overall_alignment_score=0.0,
            matched_competencies=[],
            competency_gaps=gaps,
            summary="Add skills, experience, or competency evidence to generate semantic alignment.",
        )

    profile_sims = engine.cosine_similarity_matrix([candidate_profile_text], comp_texts)[0]
    evidence_sims = (
        engine.cosine_similarity_matrix([e.text for e in evidence_items], comp_texts)
        if evidence_items
        else None
    )

    cand_skills_lower = {_normalize(s) for s in payload.candidate_skills if s.strip()}
    cand_corpus_lower = candidate_profile_text.lower()

    matched_competencies: list[CompetencyMatchItem] = []
    competency_gaps: list[CompetencyMatchItem] = []

    for idx, comp in enumerate(payload.competencies):
        profile_sim = max(0.0, float(profile_sims[idx]))
        best_ev_sim = 0.0
        matched_ev: list[MatchedEvidenceItem] = []

        if evidence_sims is not None:
            ev_scores = [
                (evidence_items[row].label, max(0.0, float(evidence_sims[row][idx])))
                for row in range(len(evidence_items))
            ]
            ev_scores.sort(key=lambda pair: pair[1], reverse=True)
            if ev_scores:
                best_ev_sim = ev_scores[0][1]
            for label, sim in ev_scores[:3]:
                if sim >= 0.28:
                    matched_ev.append(MatchedEvidenceItem(label=label, similarity=round(sim * 100.0, 1)))

        # Combine holistic profile similarity with strongest matching evidence unit
        combined_cos = max(profile_sim, 0.55 * profile_sim + 0.45 * best_ev_sim)
        score_pct = round(min(max(combined_cos * 100.0, 0.0), 100.0), 2)

        missing_reqs = [
            req
            for req in comp.required_skills
            if _normalize(req) not in cand_skills_lower and _normalize(req) not in cand_corpus_lower
        ]

        if score_pct >= 55.0:
            status = "STRONG_MATCH"
        elif score_pct >= 38.0:
            status = "PARTIAL_MATCH"
        else:
            status = "GAP"

        if matched_ev:
            top_ev = matched_ev[0]
            ev_note = f"Closest evidence: '{top_ev.label}' ({top_ev.similarity:.1f}% semantic similarity)."
        else:
            ev_note = "No closely aligned evidence found in your current profile."

        if missing_reqs:
            gap_note = f" Uncovered requirements: {', '.join(missing_reqs[:4])}."
        else:
            gap_note = " All listed skill requirements are reflected in your profile."

        item = CompetencyMatchItem(
            competency_id=comp.id,
            competency_name=comp.name,
            category=comp.category,
            similarity_score=score_pct,
            status=status,  # type: ignore[arg-type]
            matched_evidence=matched_ev,
            missing_requirements=missing_reqs,
            explanation=f"{ev_note}{gap_note}",
        )

        if status == "GAP":
            competency_gaps.append(item)
        else:
            matched_competencies.append(item)

    matched_competencies.sort(key=lambda x: x.similarity_score, reverse=True)
    competency_gaps.sort(key=lambda x: x.similarity_score)

    all_items = matched_competencies + competency_gaps
    overall = round(sum(i.similarity_score for i in all_items) / len(all_items), 2) if all_items else 0.0

    summary = (
        f"Evaluated {len(all_items)} competencies using {engine.model_name}: "
        f"{len(matched_competencies)} matched/partial and {len(competency_gaps)} gap(s) identified."
    )

    return CompetencyMatchResponse(
        model_name=engine.model_name,
        overall_alignment_score=overall,
        matched_competencies=matched_competencies,
        competency_gaps=competency_gaps,
        summary=summary,
    )


def recommend_assessments_from_gaps(
    payload: RecommendAssessmentsRequest,
    engine: EmbeddingEngine,
) -> RecommendAssessmentsResponse:
    if not payload.available_assessments:
        return RecommendAssessmentsResponse(model_name=engine.model_name, recommendations=[])

    gap_texts = [
        f"{g.name}. {g.description}".strip()
        for g in payload.competency_gaps
    ]
    assessment_texts = [
        f"{a.title}. {a.description}. Competencies: {', '.join(a.competency_names)}. Tags: {', '.join(a.tags)}".strip()
        for a in payload.available_assessments
    ]

    gap_id_set = {g.id: g.name for g in payload.competency_gaps}

    if gap_texts:
        sim_matrix = engine.cosine_similarity_matrix(gap_texts, assessment_texts)
    else:
        sim_matrix = None

    recommendations: list[AssessmentRecommendationItem] = []

    for a_idx, assessment in enumerate(payload.available_assessments):
        direct_matched_gaps = [gap_id_set[cid] for cid in assessment.competency_ids if cid in gap_id_set]

        best_sim = 0.0
        best_gap_name = ""
        semantic_matched_gaps: list[str] = list(direct_matched_gaps)

        if sim_matrix is not None:
            for g_idx, gap in enumerate(payload.competency_gaps):
                sim = max(0.0, float(sim_matrix[g_idx][a_idx]))
                if sim > best_sim:
                    best_sim = sim
                    best_gap_name = gap.name
                if sim >= 0.35 and gap.name not in semantic_matched_gaps:
                    semantic_matched_gaps.append(gap.name)

        direct_bonus = 0.25 if direct_matched_gaps else 0.0
        assigned_bonus = 0.08 if assessment.is_assigned else 0.0
        relevance = round(min((best_sim + direct_bonus + assigned_bonus) * 100.0, 100.0), 2)

        reasons: list[str] = []
        if direct_matched_gaps:
            reasons.append(f"Directly assesses gap competency: {', '.join(direct_matched_gaps)}")
        elif best_gap_name:
            reasons.append(f"Semantically targets '{best_gap_name}' ({best_sim * 100:.1f}% alignment)")
        if assessment.is_assigned:
            reasons.append("Assigned to you by an organization")
        if not reasons:
            reasons.append(f"Published {assessment.difficulty.lower()} assessment matching your skill track")

        recommendations.append(
            AssessmentRecommendationItem(
                assessment_id=assessment.id,
                title=assessment.title,
                relevance_score=relevance,
                matched_gaps=semantic_matched_gaps,
                reason="; ".join(reasons),
            )
        )

    recommendations.sort(key=lambda r: r.relevance_score, reverse=True)
    return RecommendAssessmentsResponse(
        model_name=engine.model_name,
        recommendations=recommendations[: payload.limit],
    )


def compute_candidate_job_match(
    payload: MatchRequest,
    engine: EmbeddingEngine,
) -> MatchResponse:
    req_map = {_normalize(s): s.strip() for s in payload.job_required_skills if s.strip()}
    cand_map = {_normalize(s): s.strip() for s in payload.candidate_skills if s.strip()}

    matched_skills: list[str] = []
    missing_skills: list[str] = []
    resume_lower = payload.candidate_resume_text.lower()

    for norm_req, orig_req in req_map.items():
        if norm_req in cand_map or (len(norm_req) > 1 and re.search(rf"\b{re.escape(norm_req)}\b", resume_lower)):
            matched_skills.append(orig_req)
        else:
            missing_skills.append(orig_req)

    skill_overlap = (len(matched_skills) / len(req_map)) * 100.0 if req_map else 60.0

    cand_corpus = " ".join([*payload.candidate_skills, payload.candidate_resume_text]).strip()
    job_corpus = " ".join([payload.job_title, *payload.job_required_skills, payload.job_description]).strip()

    if cand_corpus and job_corpus:
        sim = max(0.0, float(engine.cosine_similarity_matrix([cand_corpus], [job_corpus])[0][0]))
        semantic_score = round(min(sim * 100.0, 100.0), 2)
    else:
        semantic_score = 0.0

    exp_score = (
        100.0
        if payload.job_min_experience_years <= 0
        else round(min((payload.candidate_experience_years / payload.job_min_experience_years) * 100.0, 100.0), 2)
    )
    comp_score = (
        (payload.candidate_competency_score or 50.0)
        if payload.job_min_competency_score <= 0
        else round(min((payload.candidate_competency_score / payload.job_min_competency_score) * 100.0, 100.0), 2)
    )

    overall = round(0.45 * skill_overlap + 0.30 * semantic_score + 0.125 * exp_score + 0.125 * comp_score, 2)
    overall = min(max(overall, 0.0), 100.0)

    tier = (
        "STRONG_MATCH"
        if overall >= 75
        else "GOOD_MATCH"
        if overall >= 60
        else "MODERATE_MATCH"
        if overall >= 45
        else "LOW_MATCH"
    )

    explanation = (
        f"Aligned on {len(matched_skills)} of {len(req_map)} required skills ({skill_overlap:.0f}%). "
        f"Semantic profile similarity ({engine.model_name}): {semantic_score:.1f}%."
    )
    if missing_skills:
        explanation += f" Skill gaps: {', '.join(missing_skills[:5])}."

    return MatchResponse(
        match_score=overall,
        skill_overlap_score=round(skill_overlap, 2),
        semantic_similarity_score=semantic_score,
        experience_alignment_score=exp_score,
        competency_alignment_score=comp_score,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        recommendation_tier=tier,  # type: ignore[arg-type]
        explanation=explanation,
    )
