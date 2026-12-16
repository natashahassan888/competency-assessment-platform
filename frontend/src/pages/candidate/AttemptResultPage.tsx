import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { AssessmentAttempt } from '../../types';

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

  if (loading) {
    return <div className="py-5 text-center text-muted">Loading assessment result...</div>;
  }

  if (error || !attempt) {
    return <div className="alert alert-danger">{error || 'Result not found.'}</div>;
  }

  return (
    <div className="mx-auto sa-reveal" style={{ maxWidth: 900 }}>
      <div className="sa-card p-4 p-md-5 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div>
            <span className={`badge fs-6 mb-2 ${attempt.passed ? 'bg-success' : 'bg-secondary'}`}>
              {attempt.passed ? 'PASSED — ELIGIBLE FOR CERTIFICATION' : 'BELOW PASSING THRESHOLD'}
            </span>
            <h3 className="fw-bold text-navy mb-0">{attempt.assessment?.title}</h3>
            <small className="text-muted">
              Submitted: {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '—'}
            </small>
          </div>
          <div className="text-end">
            <div className="h2 fw-bold text-purple mb-0">{attempt.percentage}%</div>
            <small className="text-muted">
              {attempt.score} / {attempt.maxScore} marks
            </small>
          </div>
        </div>

        {attempt.certificate && (
          <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="fw-bold">Certificate Issued: {attempt.certificate.certificateCode}</div>
              <div className="small">Standing: {attempt.certificate.competencyTier}</div>
            </div>
            <Link to={`/verify/${attempt.certificate.certificateCode}`} className="btn btn-sm btn-success">
              Verify Credential
            </Link>
          </div>
        )}
      </div>

      <h5 className="fw-bold text-navy mb-3">Question Breakdown</h5>
      <div className="d-flex flex-column gap-3 mb-4">
        {(attempt.answers || []).map((ans, idx) => (
          <div className="sa-card p-4" key={ans.id}>
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div className="fw-semibold text-navy">
                Q{idx + 1}. {ans.question?.prompt}
              </div>
              <span className={`badge ${ans.isCorrect ? 'bg-success' : 'bg-warning text-dark'}`}>
                {ans.earnedPoints} / {ans.question?.points} marks
              </span>
            </div>
            <div className="small text-muted mb-2">
              <strong>Your Answer:</strong> {ans.selectedOption || ans.textResponse || '(No response)'}
            </div>
            {ans.aiFeedback && (
              <div className="p-2 rounded bg-light border small">
                <div className="text-purple fw-semibold">{ans.aiFeedback.feedback}</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <Link to="/candidate" className="btn btn-navy">
        Back to Dashboard
      </Link>
    </div>
  );
}
