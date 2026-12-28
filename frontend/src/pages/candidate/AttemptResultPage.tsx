import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Award, ArrowLeft } from 'lucide-react';
import { apiClient } from '../../api/client';
import { AssessmentAttempt } from '../../types';
import { LoadingState, StatusBadge } from '../../components/ui';

export function AttemptResultPage() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState<AssessmentAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!attemptId) return;
    apiClient
      .get<AssessmentAttempt>(`/attempts/${attemptId}`)
      .then((res) => setAttempt(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load attempt result.'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (attempt?.status === 'REVIEW')
    return (
      <div className="sa-card p-4">
        <h2>Waiting for review</h2>
        <Link to="/candidate">Back to dashboard</Link>
      </div>
    );
  if (loading) {
    return <LoadingState label="Loading assessment result..." />;
  }

  if (error || !attempt) {
    return (
      <div className="sa-alert sa-alert-error">
        <AlertCircle size={16} />
        <span>{error || 'Result not found.'}</span>
      </div>
    );
  }

  return (
    <div className="mx-auto sa-reveal" style={{ maxWidth: 860 }}>
      <div className="mb-3">
        <Link
          to="/candidate"
          className="small text-taupe text-decoration-none d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
      </div>

      <div className="sa-card p-4 p-md-5 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div>
            <StatusBadge tone={attempt.passed ? 'success' : 'error'} className="mb-2">
              {attempt.passed ? 'Passed' : 'Not Passed'}
            </StatusBadge>
            <h2 className="fw-bold text-ink mb-1" style={{ fontSize: '1.5rem' }}>
              {attempt.assessment?.title}
            </h2>
            <div className="small text-taupe">
              Submitted {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '—'}
            </div>
          </div>
          <div className="text-sm-end">
            <div className="fw-bold text-terracotta lh-1" style={{ fontSize: '2.2rem' }}>
              {attempt.percentage}%
            </div>
            <div className="small text-taupe mt-1">
              {attempt.score} / {attempt.maxScore} marks
            </div>
          </div>
        </div>

        {attempt.certificate && (
          <div className="sa-alert sa-alert-success justify-content-between flex-wrap align-items-center mt-3">
            <div className="d-flex align-items-center gap-2">
              <Award size={18} />
              <div>
                <div className="fw-semibold">
                  Certificate Issued: {attempt.certificate.certificateCode}
                </div>
                <div className="small">Standing: {attempt.certificate.competencyTier}</div>
              </div>
            </div>
            <Link to="/candidate/certificates" className="btn btn-sm btn-sage">
              My certificates
            </Link>
          </div>
        )}

        {attempt.aiAnalysis && (
          <div className="sa-subpanel p-3 mt-3 small">
            <div className="fw-semibold text-ink mb-1">
              Competency Level: {attempt.aiAnalysis.competency_level} · Readiness:{' '}
              {attempt.aiAnalysis.readiness_score}%
            </div>
            <div className="text-taupe">{attempt.aiAnalysis.summary}</div>
          </div>
        )}
      </div>

      <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.08rem' }}>
        Question Breakdown
      </h5>
      <div className="d-flex flex-column gap-3 mb-4">
        {(attempt.answers || []).map((ans, idx) => (
          <div className="sa-card p-4" key={ans.id}>
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div className="fw-semibold text-ink">
                Q{idx + 1}. {ans.question?.prompt}
              </div>
              <StatusBadge tone={ans.isCorrect ? 'success' : 'warning'}>
                {ans.earnedPoints} / {ans.question?.points}
              </StatusBadge>
            </div>
            <div className="small text-taupe mb-2">
              <strong className="text-ink">Your Answer:</strong>{' '}
              {ans.selectedOption || ans.textResponse || '(No response)'}
            </div>
            {ans.aiFeedback && (
              <div className="sa-subpanel p-2 px-3 small">
                <div className="text-sage fw-medium">{ans.aiFeedback.feedback}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
