import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileText, Search } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Assessment, AssessmentAssignment } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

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
    const q = search.toLowerCase();
    const matchesSearch =
      a.title.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      (a.tags || []).some((t) => t.toLowerCase().includes(q)) ||
      (a.competencies || []).some((c) => c.name.toLowerCase().includes(q));
    const matchesDiff = difficulty === 'ALL' || a.difficulty === difficulty;
    return matchesSearch && matchesDiff;
  });

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Assessments
        </h2>
      </div>

      {/* Filters */}
      <div className="sa-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-8">
            <div className="position-relative">
              <Search
                size={16}
                className="position-absolute top-50 start-0 translate-middle-y ms-3 text-taupe"
              />
              <input
                type="text"
                className="form-control ps-5"
                placeholder="Search by title, competency, or skill..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
            >
              <option value="ALL">All Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading assessments..." />
      ) : filtered.length === 0 ? (
        <div className="sa-card">
          <EmptyState
            title="No assessments found"
            description="Try adjusting your search or difficulty filter."
          />
        </div>
      ) : (
        <div className="sa-card overflow-hidden">
          <div className="table-responsive">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Competencies</th>
                  <th>Level</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((assessment) => {
                  const assign = assignmentByAssessment.get(assessment.id);
                  return (
                    <tr key={assessment.id}>
                      <td style={{ minWidth: 230 }}>
                        <div className="fw-semibold text-ink">{assessment.title}</div>
                        <div className="small text-taupe" style={{ maxWidth: 360 }}>
                          {assessment.description}
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          {(assessment.competencies || []).length > 0 ? (
                            assessment.competencies!.map((c) => (
                              <span key={c.id} className="sa-chip">{c.name}</span>
                            ))
                          ) : (
                            <span className="small text-taupe">
                              {assessment.category?.name || 'General'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone="neutral">{assessment.difficulty}</StatusBadge>
                      </td>
                      <td className="text-taupe small" style={{ whiteSpace: 'nowrap' }}>
                        <div className="d-flex align-items-center gap-1">
                          <Clock size={13} />
                          {assessment.durationMinutes} min
                        </div>
                        <div className="d-flex align-items-center gap-1 mt-1">
                          <FileText size={13} />
                          {assessment.questionCount ?? assessment.questions?.length ?? 0} Q · {assessment.passingScore}% pass
                        </div>
                      </td>
                      <td>
                        {assign ? (
                          <StatusBadge
                            tone={
                              assign.status === 'COMPLETED'
                                ? 'success'
                                : assign.status === 'IN_PROGRESS'
                                  ? 'warning'
                                  : 'terracotta'
                            }
                          >
                            {assign.status === 'COMPLETED'
                              ? 'Completed'
                              : assign.status === 'IN_PROGRESS'
                                ? 'In Progress'
                                : 'Assigned'}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="sage">Available</StatusBadge>
                        )}
                      </td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            assign?.status === 'IN_PROGRESS' ? 'btn-terracotta' : 'btn-outline-stone'
                          }`}
                          onClick={() => navigate(`/candidate/assessments/${assessment.id}/take`)}
                        >
                          {assign?.status === 'IN_PROGRESS'
                            ? 'Resume'
                            : assign?.status === 'COMPLETED'
                              ? 'Retake'
                              : 'Start'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
