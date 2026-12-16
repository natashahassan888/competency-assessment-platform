import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  AiRecommendationsResponse,
  AssessmentAssignment,
  AssessmentAttempt,
  Certificate,
} from '../../types';

export function CandidateDashboard() {
  const { user, refreshProfile } = useAuth();
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [recommendations, setRecommendations] = useState<AiRecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshProfile();
    Promise.all([
      apiClient.get<AssessmentAttempt[]>('/attempts/my'),
      apiClient.get<AssessmentAssignment[]>('/assessments/assigned/my'),
      apiClient.get<Certificate[]>('/certificates/my'),
    ])
      .then(([attRes, assignRes, certRes]) => {
        setAttempts(attRes.data);
        setAssignments(assignRes.data);
        setCertificates(certRes.data);
      })
      .finally(() => setLoading(false));

    apiClient
      .get<AiRecommendationsResponse>('/competencies/ai-recommendations')
      .then((res) => setRecommendations(res.data))
      .catch(() => setRecommendations(null));
  }, [refreshProfile]);

  const profile = user?.candidateProfile;
  const graded = attempts.filter((a) => a.status === 'GRADED');
  const pendingAssignments = assignments.filter((a) => a.status !== 'COMPLETED');

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold text-navy mb-1">Welcome, {user?.fullName}</h3>
          <p className="text-muted mb-0 small">{profile?.headline || 'Candidate Competency Workspace'}</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/candidate/competencies" className="btn btn-purple">
            Competencies &amp; AI Match
          </Link>
          <Link to="/candidate/assessments" className="btn btn-outline-navy">
            All Assessments
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3 h-100">
            <div className="small text-muted fw-semibold">Assigned Assessments</div>
            <div className="fs-2 fw-bold text-purple mt-1">{pendingAssignments.length}</div>
            <div className="small text-muted">Total assigned: {assignments.length}</div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3 h-100">
            <div className="small text-muted fw-semibold">Completed Assessments</div>
            <div className="fs-2 fw-bold text-navy mt-1">{graded.length}</div>
            <div className="small text-muted">
              Passed: {graded.filter((a) => a.passed).length}
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3 h-100">
            <div className="small text-muted fw-semibold">Certificates Earned</div>
            <div className="fs-2 fw-bold text-navy mt-1">{certificates.length}</div>
            <Link to="/candidate/certificates" className="small text-purple text-decoration-none fw-semibold">
              View Credentials →
            </Link>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3 h-100">
            <div className="small text-muted fw-semibold">Assessment Readiness</div>
            <div className="d-flex align-items-baseline gap-2 mt-1">
              <span className="fs-2 fw-bold text-navy">{Math.round(profile?.readinessScore || 0)}%</span>
              <span className="badge badge-navy">{profile?.competencyLevel || 'FOUNDATIONAL'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Assigned & Recommended Assessments */}
        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="sa-card p-4">
            <h5 className="fw-bold text-navy mb-3">Assigned to You</h5>
            {loading ? (
              <div className="text-muted small">Loading assignments...</div>
            ) : assignments.length === 0 ? (
              <div className="text-muted small">No assessments have been assigned yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {assignments.map((assign) => (
                  <div className="p-3 rounded border bg-light" key={assign.id}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="fw-semibold text-navy small">{assign.assessment?.title}</div>
                      <span
                        className={`badge ${
                          assign.status === 'COMPLETED'
                            ? 'bg-success'
                            : assign.status === 'IN_PROGRESS'
                              ? 'bg-warning text-dark'
                              : 'badge-purple'
                        }`}
                      >
                        {assign.status}
                      </span>
                    </div>
                    {assign.dueDate && (
                      <div className="small text-muted mt-1">
                        Due: {new Date(assign.dueDate).toLocaleDateString()}
                      </div>
                    )}
                    {assign.status !== 'COMPLETED' && (
                      <Link
                        to={`/candidate/assessments/${assign.assessmentId}/take`}
                        className="btn btn-sm btn-purple mt-2"
                      >
                        {assign.status === 'IN_PROGRESS' ? 'Resume Assessment' : 'Start Assigned Assessment'}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sa-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-navy mb-0">Recommended Next Assessments</h5>
              <Link to="/candidate/competencies" className="small text-purple text-decoration-none fw-semibold">
                Full Analysis →
              </Link>
            </div>
            {!recommendations ? (
              <div className="text-muted small">
                Open Competencies &amp; AI Match to generate Sentence Transformer recommendations.
              </div>
            ) : recommendations.recommendations.length === 0 ? (
              <div className="text-muted small">All published assessments have been completed.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {recommendations.recommendations.slice(0, 3).map((rec) => (
                  <div className="p-3 rounded border bg-light" key={rec.assessment_id}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="fw-semibold text-navy small">{rec.title}</div>
                      <span className="badge badge-purple">{rec.relevance_score}%</span>
                    </div>
                    <div className="small text-muted mt-1">{rec.reason}</div>
                    <Link
                      to={`/candidate/assessments/${rec.assessment_id}/take`}
                      className="btn btn-sm btn-outline-purple mt-2"
                    >
                      Take Assessment
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Attempts */}
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-bold text-navy mb-3">Recent Assessment Results</h5>
            {loading ? (
              <div className="text-muted small">Loading attempts...</div>
            ) : attempts.length === 0 ? (
              <div className="text-muted small">
                No attempts yet. Start an assigned or recommended assessment to see your results here.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead>
                    <tr className="text-muted">
                      <th>Assessment</th>
                      <th>Marks</th>
                      <th>Percentage</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th className="text-end">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map((a) => (
                      <tr key={a.id}>
                        <td className="fw-semibold text-navy">{a.assessment?.title || 'Assessment'}</td>
                        <td>
                          {a.status === 'GRADED' ? `${a.score} / ${a.maxScore}` : '—'}
                        </td>
                        <td>
                          {a.status === 'GRADED' ? (
                            <span className="fw-bold text-purple">{a.percentage}%</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {a.status === 'IN_PROGRESS' ? (
                            <Link
                              to={`/candidate/assessments/${a.assessmentId}/take`}
                              className="badge bg-warning text-dark text-decoration-none"
                            >
                              Resume
                            </Link>
                          ) : a.passed ? (
                            <span className="badge bg-success">Passed</span>
                          ) : (
                            <span className="badge bg-secondary">Not Passed</span>
                          )}
                        </td>
                        <td className="text-muted">
                          {new Date(a.submittedAt || a.startedAt).toLocaleDateString()}
                        </td>
                        <td className="text-end">
                          {a.status === 'GRADED' && (
                            <Link
                              to={`/candidate/attempts/${a.id}`}
                              className="btn btn-sm btn-outline-purple"
                            >
                              View Result
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
