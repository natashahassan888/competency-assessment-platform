from __future__ import annotations

from collections import defaultdict
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from app.schemas import (
    CompetencyAssessmentRequest,
    CompetencyAssessmentResponse,
)

LEVEL_LABELS = ["FOUNDATIONAL", "INTERMEDIATE", "ADVANCED", "EXPERT"]
DIFFICULTY_WEIGHTS = {"BEGINNER": 0.85, "INTERMEDIATE": 1.0, "ADVANCED": 1.2}


class CompetencyModelService:
    """Deterministic Scikit-learn classifier + regressor trained on structured attempt metrics."""

    def __init__(self) -> None:
        self.classifier: Pipeline
        self.regressor: Pipeline
        self._train_models()

    def _train_models(self) -> None:
        rng = np.random.default_rng(42)
        features = []
        levels = []
        readiness_targets = []

        for _ in range(800):
            avg_score = rng.uniform(20.0, 100.0)
            diff_idx = rng.uniform(0.85, 1.2)
            consistency = np.clip(avg_score / 100.0 + rng.normal(0, 0.08), 0.0, 1.0)
            speed_eff = rng.uniform(0.3, 1.0)
            exp_norm = rng.uniform(0.0, 1.0)
            skill_density = rng.uniform(0.0, 1.0)

            composite = (
                0.52 * (avg_score / 100.0)
                + 0.16 * ((diff_idx - 0.85) / 0.35)
                + 0.14 * consistency
                + 0.08 * speed_eff
                + 0.05 * exp_norm
                + 0.05 * skill_density
            ) * 100.0
            composite = float(np.clip(composite + rng.normal(0, 2.0), 0.0, 100.0))

            if composite >= 82:
                lvl = 3
            elif composite >= 65:
                lvl = 2
            elif composite >= 45:
                lvl = 1
            else:
                lvl = 0

            features.append([avg_score, diff_idx, consistency, speed_eff, exp_norm, skill_density])
            levels.append(lvl)
            readiness_targets.append(composite)

        X = np.array(features, dtype=float)
        y_cls = np.array(levels, dtype=int)
        y_reg = np.array(readiness_targets, dtype=float)

        self.classifier = Pipeline(
            [
                ("scaler", StandardScaler()),
                ("rf", RandomForestClassifier(n_estimators=80, max_depth=8, random_state=42)),
            ]
        )
        self.classifier.fit(X, y_cls)

        self.regressor = Pipeline(
            [
                ("scaler", StandardScaler()),
                ("ridge", Ridge(alpha=1.0)),
            ]
        )
        self.regressor.fit(X, y_reg)

    def assess(self, payload: CompetencyAssessmentRequest) -> CompetencyAssessmentResponse:
        if not payload.attempts:
            base_readiness = round(min(25.0 + payload.skills_count * 2.5 + payload.experience_years * 3.0, 55.0), 2)
            return CompetencyAssessmentResponse(
                competency_level="FOUNDATIONAL",
                confidence=0.65,
                readiness_score=base_readiness,
                percentile_estimate=max(10, min(int(base_readiness), 55)),
                strengths=["Profile initialized"] if payload.skills_count > 0 else [],
                growth_areas=["Complete at least one competency assessment to unlock verified profiling."],
                summary="Initial baseline derived from profile skills and experience; take an assessment for full classification.",
            )

        weighted_scores = []
        diff_indices = []
        efficiencies = []
        cat_scores: dict[str, list[float]] = defaultdict(list)

        for att in payload.attempts:
            weight = DIFFICULTY_WEIGHTS.get(att.difficulty, 1.0)
            weighted_scores.append(min(att.score_percentage * weight, 100.0))
            diff_indices.append(weight)
            efficiencies.append(max(0.2, min(1.0, 1.15 - abs(att.time_spent_ratio - 0.7))))
            cat_scores[att.category or "General"].append(att.score_percentage)

        avg_weighted = float(np.mean(weighted_scores))
        avg_diff = float(np.mean(diff_indices))
        pass_consistency = float(
            np.mean([1.0 if a.score_percentage >= 70.0 else a.score_percentage / 100.0 for a in payload.attempts])
        )
        avg_eff = float(np.mean(efficiencies))
        exp_norm = min(payload.experience_years / 10.0, 1.0)
        skill_density = min(payload.skills_count / 15.0, 1.0)

        X_sample = np.array([[avg_weighted, avg_diff, pass_consistency, avg_eff, exp_norm, skill_density]])
        probs = self.classifier.predict_proba(X_sample)[0]
        pred_idx = int(np.argmax(probs))
        confidence = round(float(probs[pred_idx]), 3)
        readiness = round(float(np.clip(self.regressor.predict(X_sample)[0], 0.0, 100.0)), 2)

        cat_avgs = {cat: float(np.mean(vals)) for cat, vals in cat_scores.items()}
        sorted_cats = sorted(cat_avgs.items(), key=lambda item: item[1], reverse=True)
        strengths = [f"{cat} ({score:.0f}%)" for cat, score in sorted_cats if score >= 70.0][:3]
        growth_areas = [f"{cat} ({score:.0f}%)" for cat, score in reversed(sorted_cats) if score < 70.0][:3]

        if not strengths and sorted_cats:
            top_cat, top_val = sorted_cats[0]
            strengths = [f"{top_cat} ({top_val:.0f}%)"]

        percentile = int(np.clip(round(readiness * 0.96), 5, 99))
        level = LEVEL_LABELS[pred_idx]

        summary = (
            f"Classified as {level} readiness with {readiness:.1f}% score "
            f"(estimated {percentile}th percentile across {len(payload.attempts)} attempt(s))."
        )

        return CompetencyAssessmentResponse(
            competency_level=level,  # type: ignore[arg-type]
            confidence=confidence,
            readiness_score=readiness,
            percentile_estimate=percentile,
            strengths=strengths,
            growth_areas=growth_areas,
            summary=summary,
        )
