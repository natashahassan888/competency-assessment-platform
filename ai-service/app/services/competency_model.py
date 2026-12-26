from collections import defaultdict
from app.schemas import CompetencyAssessmentResponse

class CompetencyModelService:
    # Only assessed work contributes to this descriptive average.
    def assess(self, payload):
        by_skill = defaultdict(list)
        for attempt in payload.attempts:
            by_skill[attempt.category].append(attempt.score_percentage)
        averages = {k:sum(v)/len(v) for k,v in by_skill.items()}
        mean = sum(a.score_percentage for a in payload.attempts)/max(1,len(payload.attempts))
        level = 'EXPERT' if mean>=90 else 'ADVANCED' if mean>=80 else 'INTERMEDIATE' if mean>=60 else 'FOUNDATIONAL'
        return CompetencyAssessmentResponse(competency_level=level, readiness_score=round(mean,2),
            confidence=0, percentile_estimate=0,
            strengths=[k for k,v in averages.items() if v>=70],
            growth_areas=[k for k,v in averages.items() if v<70],
            summary=f'{len(payload.attempts)} graded attempts. Mean score {mean:.1f}%.')
