import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { Assessment, AssessmentAttempt, Certificate } from '../../types';

interface StartResponse {
  attempt: AssessmentAttempt;
  assessment: Assessment;
}

interface SubmitResponse {
  attempt: AssessmentAttempt;
  certificate: Certificate | null;
}

export function TakeAssessmentPage() {
  const { assessmentId } = useParams();
  const [attemptId, setAttemptId] = useState<string>('');
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, { selectedOption?: string; textResponse?: string }>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!assessmentId) return;
    apiClient
      .post<StartResponse>(`/attempts/start/${assessmentId}`)
      .then(({ data }) => {
        setAttemptId(data.attempt.id);
        setAssessment(data.assessment);
        const totalSecs = data.assessment.durationMinutes * 60;
        const elapsedSecs = Math.floor(
          (Date.now() - new Date(data.attempt.startedAt).getTime()) / 1000,
        );
        setSecondsLeft(Math.max(30, totalSecs - elapsedSecs));
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Could not start assessment.');
      })
      .finally(() => setLoading(false));
  }, [assessmentId]);

  const handleSubmit = useCallback(async () => {
    if (!attemptId || !assessment || submitting || result) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        answers: (assessment.questions || []).map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id]?.selectedOption,
          textResponse: answers[q.id]?.textResponse,
        })),
      };
      const { data } = await apiClient.post<SubmitResponse>(`/attempts/${attemptId}/submit`, payload);
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, assessment, answers, submitting, result]);

  useEffect(() => {
    if (!assessment || result || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [assessment, result, secondsLeft, handleSubmit]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="py-5 text-center text-muted">Preparing assessment session...</div>;
  }

  if (error && !assessment) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (result) {
    const { attempt, certificate } = result;
    return (
      <div className="mx-auto sa-reveal" style={{ maxWidth: 900 }}>
        <div className="sa-card p-4 p-md-5 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <span className={`badge fs-6 mb-2 ${attempt.passed ? 'bg-success' : 'bg-secondary'}`}>
                {attempt.passed ? 'PASSED — ELIGIBLE FOR CERTIFICATION' : 'BELOW PASSING THRESHOLD'}
              </span>
              <h3 className="fw-bold text-navy mb-0">{assessment?.title}</h3>
            </div>
            <div className="text-end">
              <div className="h2 fw-bold text-purple mb-0">{attempt.percentage}%</div>
              <small className="text-muted">
                {attempt.score} / {attempt.maxScore} marks
              </small>
            </div>
          </div>

          {certificate && (
            <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div className="fw-bold">
                  Certificate Issued: {certificate.certificateCode}
                </div>
                <div className="small">Standing: {certificate.competencyTier}</div>
              </div>
              <Link to="/candidate/certificates" className="btn btn-sm btn-success">
                View &amp; Print Certificate
              </Link>
            </div>
          )}

          {attempt.aiAnalysis && (
            <div className="p-3 rounded bg-light border mt-3">
              <div className="fw-semibold text-navy small mb-1">
                Updated Assessment Readiness: {attempt.aiAnalysis.competency_level} ({attempt.aiAnalysis.readiness_score}%)
              </div>
              <div className="small text-muted">{attempt.aiAnalysis.summary}</div>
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
                  {ans.aiFeedback.matched_keywords?.length > 0 && (
                    <div className="text-success mt-1">
                      Matched concepts: {ans.aiFeedback.matched_keywords.join(', ')}
                    </div>
                  )}
                  {ans.aiFeedback.missing_keywords?.length > 0 && (
                    <div className="text-muted mt-1">
                      Missing rubric concepts: {ans.aiFeedback.missing_keywords.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <Link to="/candidate/assessments" className="btn btn-navy">
          Back to Assessments
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto" style={{ maxWidth: 900 }}>
      <div className="sa-card p-3 p-md-4 mb-4 sticky-top" style={{ top: 12, zIndex: 10 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h4 className="fw-bold text-navy mb-0">{assessment?.title}</h4>
            <small className="text-muted">
              Passing Threshold: {assessment?.passingScore}% • {assessment?.questions?.length || 0} Questions
            </small>
          </div>
          <div className="d-flex align-items-center gap-3">
            <div
              className={`px-3 py-2 rounded fw-bold ${
                secondsLeft < 120 ? 'bg-danger text-white' : 'bg-navy text-white'
              }`}
            >
              {formatTime(secondsLeft)}
            </div>
            <button
              className="btn btn-purple"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Assessment'}
            </button>
          </div>
        </div>
        {error && <div className="alert alert-danger mt-2 mb-0 py-2 small">{error}</div>}
      </div>

      {assessment?.instructions && (
        <div className="sa-card p-3 mb-4 bg-light">
          <div className="small fw-bold text-navy mb-1">Assessment Instructions</div>
          <div className="small text-muted">{assessment.instructions}</div>
        </div>
      )}

      <div className="d-flex flex-column gap-4 mb-5">
        {(assessment?.questions || []).map((q, idx) => (
          <div className="sa-card p-4" key={q.id}>
            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
              <h6 className="fw-bold text-navy mb-0">
                Question {idx + 1}: {q.prompt}
              </h6>
              <span className="badge badge-purple flex-shrink-0">{q.points} marks</span>
            </div>

            {q.type === 'MCQ' ? (
              <div className="d-flex flex-column gap-2">
                {q.options.map((opt) => {
                  const isSelected = answers[q.id]?.selectedOption === opt;
                  return (
                    <div
                      key={opt}
                      className={`sa-option-card d-flex align-items-center gap-3 ${isSelected ? 'selected' : ''}`}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: { ...prev[q.id], selectedOption: opt },
                        }))
                      }
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={isSelected}
                        onChange={() => {}}
                        className="form-check-input mt-0"
                      />
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Write a clear technical explanation..."
                  value={answers[q.id]?.textResponse || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: { ...prev[q.id], textResponse: e.target.value },
                    }))
                  }
                />
                <small className="text-muted">
                  Evaluated server-side against rubric concepts and semantic similarity.
                </small>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
