import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, CalendarClock, CheckCircle2, Clock, FileText } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  AiRecommendationsResponse,
  AssessmentAssignment,
  AssessmentAttempt,
  Certificate,
} from '../../types';
import { EmptyState, LoadingState, ReadinessRing, StatusBadge } from '../../components/ui';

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
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const graded = attempts.filter((a) => a.status === 'GRADED');
  const passedCount = graded.filter((a) => a.passed).length;
  const pendingAssignments = assignments.filter(
    (a) =>
      !attempts.some((t) => t.assessmentId === a.assessmentId && t.status === 'REVIEW') &&
      a.status !== 'COMPLETED',
  );
  const nextAssignment =
    pendingAssignments.find((a) => a.status === 'IN_PROGRESS') || pendingAssignments[0] || null;

  return (
    <div className="sa-reveal">
      {graded.length > 0 && (
        <div className="sa-card p-3 mb-3">
          <strong>Recent scores</strong>
          {graded.slice(0, 4).map((t) => (
            <div key={t.id} className="d-flex flex-wrap gap-3 align-items-center mt-2">
              <span className="me-auto">{t.assessment?.title}</span>
              <progress value={t.percentage} max={100} />
              {t.percentage}%
            </div>
          ))}
        </div>
      )}
      {/* Greeting */}
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-1" style={{ fontSize: '1.65rem' }}>
          Welcome back, {firstName}
        </h2>
      </div>

      {/* 3 Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <CalendarClock size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Assigned</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {pendingAssignments.length}
              </div>
              {assignments.length !== pendingAssignments.length && (
                <div className="text-taupe mt-1" style={{ fontSize: '0.76rem' }}>
                  Total: {assignments.length}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-sm-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <CheckCircle2 size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Completed</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {graded.length}
              </div>
              <div className="text-taupe mt-1" style={{ fontSize: '0.76rem' }}>
                Passed: {passedCount}
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <Award size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Certificates</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {certificates.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Next Assessment + Readiness */}
      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Next Assessment
            </h5>
            {loading ? (
              <LoadingState label="Loading assignments..." />
            ) : nextAssignment ? (
              <div className="d-flex flex-column flex-grow-1 justify-content-between">
                <div>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div className="fw-semibold text-ink" style={{ fontSize: '1.02rem' }}>
                      {nextAssignment.assessment?.title || 'Assigned Assessment'}
                    </div>
                    <StatusBadge
                      tone={nextAssignment.status === 'IN_PROGRESS' ? 'warning' : 'terracotta'}
                    >
                      {nextAssignment.status === 'IN_PROGRESS' ? 'In Progress' : 'Assigned'}
                    </StatusBadge>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-3 small text-taupe mb-3">
                    {nextAssignment.assessment?.durationMinutes && (
                      <span className="d-inline-flex align-items-center gap-1">
                        <Clock size={14} />
                        {nextAssignment.assessment.durationMinutes} mins
                      </span>
                    )}
                    {nextAssignment.assessment?.questionCount != null && (
                      <span className="d-inline-flex align-items-center gap-1">
                        <FileText size={14} />
                        {nextAssignment.assessment.questionCount} questions
                      </span>
                    )}
                    {nextAssignment.dueDate && (
                      <span>Due {new Date(nextAssignment.dueDate).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                <div className="d-flex justify-content-end pt-2">
                  <Link
                    to={`/candidate/assessments/${nextAssignment.assessmentId}/take`}
                    className="btn btn-terracotta"
                  >
                    {nextAssignment.status === 'IN_PROGRESS' ? 'Resume Assessment' : 'Start Assessment'}
                  </Link>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No pending assignments"
                description="Browse available assessments to continue building verified credentials."
                action={
                  <Link to="/candidate/assessments" className="btn btn-sm btn-outline-stone">
                    Browse Assessments
                  </Link>
                }
              />
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Assessment Readiness
            </h5>
            <div className="d-flex align-items-center gap-3 flex-grow-1">
              <ReadinessRing percentage={profile?.readinessScore || 0} size={88} strokeWidth={7} />
              <div>
                <StatusBadge tone="sage" className="mb-2">
                  {profile?.competencyLevel || 'FOUNDATIONAL'}
                </StatusBadge>
                <div className="small text-taupe">
                  Based on your current skills and completed assessments.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Results + Recommended */}
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Recent Results
            </h5>
            {loading ? (
              <LoadingState label="Loading results..." />
            ) : attempts.length === 0 ? (
              <EmptyState
                title="No assessment attempts yet"
                description="Completed assessments will appear here with scores and breakdown."
              />
            ) : (
              <>
                <div className="table-responsive flex-grow-1">
                  <table className="sa-table">
                    <thead>
                      <tr>
                        <th>Assessment</th>
                        <th>Score</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attempts.slice(0, 5).map((a) => (
                        <tr key={a.id}>
                          <td className="fw-medium text-ink">{a.assessment?.title || 'Assessment'}</td>
                          <td className="fw-semibold text-ink">
                            {a.status === 'GRADED' ? `${a.percentage}%` : '—'}
                          </td>
                          <td>
                            {a.status === 'IN_PROGRESS' ? (
                              <StatusBadge tone="warning">In Progress</StatusBadge>
                            ) : a.status === 'REVIEW' ? (
                              <StatusBadge tone="warning">In review</StatusBadge>
                            ) : a.passed ? (
                              <StatusBadge tone="success">Passed</StatusBadge>
                            ) : (
                              <StatusBadge tone="error">Not Passed</StatusBadge>
                            )}
                          </td>
                          <td className="text-end">
                            {a.status === 'IN_PROGRESS' ? (
                              <Link
                                to={`/candidate/assessments/${a.assessmentId}/take`}
                                className="small fw-semibold text-terracotta text-decoration-none"
                              >
                                Resume
                              </Link>
                            ) : (
                              <Link
                                to={`/candidate/attempts/${a.id}`}
                                className="small fw-semibold text-sage text-decoration-none"
                              >
                                View
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pt-3 border-top mt-2">
                  <Link
                    to="/candidate/assessments"
                    className="small fw-semibold text-ink text-decoration-none d-inline-flex align-items-center gap-1"
                  >
                    View All Assessments
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Recommended for You
            </h5>
            {!recommendations ? (
              <div className="d-flex flex-column justify-content-between flex-grow-1">
                <p className="small text-taupe mb-3">
                  Run competency analysis to receive targeted assessment recommendations.
                </p>
                <div>
                  <Link to="/candidate/competencies" className="btn btn-outline-stone btn-sm">
                    Open Competencies &amp; Match
                  </Link>
                </div>
              </div>
            ) : recommendations.recommendations.length === 0 ? (
              <EmptyState
                title="All caught up"
                description="All published assessments have been completed."
              />
            ) : (
              <div className="d-flex flex-column gap-3 flex-grow-1">
                {recommendations.recommendations.slice(0, 2).map((rec) => (
                  <div
                    key={rec.assessment_id}
                    className="p-3 rounded border"
                    style={{ borderColor: '#E4DCD0' }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <div className="fw-semibold text-ink small">{rec.title}</div>
                      <StatusBadge tone="terracotta">{rec.relevance_score}%</StatusBadge>
                    </div>
                    <p className="small text-taupe mb-3">{rec.reason}</p>
                    <Link
                      to={`/candidate/assessments/${rec.assessment_id}/take`}
                      className="btn btn-outline-stone btn-sm"
                    >
                      Take Assessment
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
