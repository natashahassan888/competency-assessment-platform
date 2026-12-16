import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { Assessment, AssessmentAssignment } from '../../types';

export function AssessmentsCatalogPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      apiClient.get<Assessment[]>('/assessments'),
      apiClient.get<AssessmentAssignment[]>('/assessments/assigned/my'),
    ])
      .then(([aRes, assignRes]) => {
        setAssessments(aRes.data);
        setAssignments(assignRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const assignmentByAssessment = new Map(assignments.map((a) => [a.assessmentId, a]));

  const filtered = assessments.filter((a) => {
    const matchesSearch =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase()) ||
      (a.tags || []).some((t) => t.toLowerCase().includes(search.toLowerCase())) ||
      (a.competencies || []).some((c) => c.name.toLowerCase().includes(search.toLowerCase()));
    const matchesDiff = difficulty === 'ALL' || a.difficulty === difficulty;
    return matchesSearch && matchesDiff;
  });

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h3 className="fw-bold text-navy mb-1">Competency Assessments</h3>
        <p className="text-muted small mb-0">
          Review assigned and published competency evaluations. Passing eligible assessments issues a verifiable certificate.
        </p>
      </div>

      <div className="sa-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Search by title, competency, or skill tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="ALL">All Difficulty Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5 text-muted">Loading assessments...</div>
      ) : filtered.length === 0 ? (
        <div className="sa-card p-5 text-center text-muted">No assessments match your filter.</div>
      ) : (
        <div className="row g-4">
          {filtered.map((assessment) => {
            const assign = assignmentByAssessment.get(assessment.id);
            return (
              <div className="col-md-6 col-xl-4" key={assessment.id}>
                <div className="sa-card sa-card-hover p-4 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <span className="badge badge-purple">{assessment.difficulty}</span>
                    {assign ? (
                      <span className="badge bg-navy">Assigned ({assign.status})</span>
                    ) : (
                      <span className="badge badge-navy">{assessment.category?.name || 'General'}</span>
                    )}
                  </div>
                  <h5 className="fw-bold text-navy mt-1">{assessment.title}</h5>
                  <p className="text-muted small flex-grow-1">{assessment.description}</p>

                  {assessment.competencies && assessment.competencies.length > 0 && (
                    <div className="mb-2">
                      <div className="small fw-semibold text-navy mb-1">Associated Competencies:</div>
                      <div className="d-flex flex-wrap gap-1">
                        {assessment.competencies.map((c) => (
                          <span key={c.id} className="badge bg-purple-soft">
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="d-flex justify-content-between text-muted small border-top pt-3 mb-3">
                    <span>{assessment.durationMinutes} min</span>
                    <span>{assessment.questionCount ?? assessment.questions?.length ?? 0} questions</span>
                    <span>Pass: {assessment.passingScore}%</span>
                  </div>

                  <button
                    className="btn btn-purple w-100"
                    onClick={() => navigate(`/candidate/assessments/${assessment.id}/take`)}
                  >
                    {assign?.status === 'IN_PROGRESS' ? 'Resume Assessment' : 'Start Assessment'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
