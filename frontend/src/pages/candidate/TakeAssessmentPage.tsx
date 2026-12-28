import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Award, CheckCircle2, Clock } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Assessment, AssessmentAttempt, Certificate } from '../../types';
import { ConfirmDialog, LoadingState, StatusBadge } from '../../components/ui';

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
  const [answers, setAnswers] = useState<
    Record<string, { selectedOption?: string; textResponse?: string }>
  >({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [saved, setSaved] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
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
        const elapsedSecs = Math.floor((Date.now() - new Date(data.attempt.startedAt).getTime()) / 1000);
        setAnswers(Object.fromEntries((data.attempt.draft || []).map((x) => [x.questionId, x])));
        const end = data.attempt.deadline
          ? Date.parse(data.attempt.deadline)
          : Date.now() + (totalSecs - elapsedSecs) * 1000;
        setDeadline(end);
        setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Could not start assessment.');
      })
      .finally(() => setLoading(false));
  }, [assessmentId]);

  const handleSubmit = useCallback(async () => {
    if (!attemptId || !assessment || submitting || result) return;
    setConfirmOpen(false);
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

  // Save only the latest edits after typing pauses.
  useEffect(() => {
    if (!attemptId || result || submitting || !Object.keys(answers).length) return;
    setSaved('Saving…');
    const timer = setTimeout(
      () =>
        apiClient
          .post('/attempts/' + attemptId + '/draft', {
            answers: Object.entries(answers).map(([questionId, value]) => ({ questionId, ...value })),
          })
          .then(() => setSaved('Saved'))
          .catch(() => setSaved('Draft not saved')),
      250,
    );
    return () => clearTimeout(timer);
  }, [answers, attemptId, result, submitting]);
  // A refresh cannot extend the deadline set by Nest.
  useEffect(() => {
    if (!deadline || result || submitting) return;
    if (secondsLeft === 0) {
      if (!error) void handleSubmit();
      return;
    }
    const timer = setInterval(
      () => setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      500,
    );
    return () => clearInterval(timer);
  }, [deadline, result, submitting, secondsLeft, handleSubmit, error]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (loading) {
    return <LoadingState label="Preparing assessment session..." />;
  }

  if (error && !assessment) {
    return (
      <div className="sa-alert sa-alert-error">
        <AlertCircle size={16} />
        <span>{error}</span>
      </div>
    );
  }

  if (result?.attempt.status === 'REVIEW')
    return (
      <div className="sa-card p-4">
        <h2>Waiting for review</h2>
        <Link to="/candidate">Back to dashboard</Link>
      </div>
    );
  if (result) {
    const { attempt, certificate } = result;
    return (
      <div className="mx-auto sa-reveal" style={{ maxWidth: 860 }}>
        <div className="sa-card p-4 p-md-5 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <StatusBadge tone={attempt.passed ? 'success' : 'error'} className="mb-2">
                {attempt.passed ? 'Passed' : 'Not Passed'}
              </StatusBadge>
              <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.45rem' }}>
                {assessment?.title}
              </h2>
            </div>
            <div className="text-sm-end">
              <div className="fw-bold text-terracotta lh-1" style={{ fontSize: '2.1rem' }}>
                {attempt.percentage}%
              </div>
              <small className="text-taupe">
                {attempt.score} / {attempt.maxScore} marks
              </small>
            </div>
          </div>

          {certificate && (
            <div className="sa-alert sa-alert-success justify-content-between flex-wrap align-items-center mt-3">
              <div className="d-flex align-items-center gap-2">
                <Award size={18} />
                <div>
                  <div className="fw-semibold">Certificate Issued: {certificate.certificateCode}</div>
                  <div className="small">Standing: {certificate.competencyTier}</div>
                </div>
              </div>
              <Link to="/candidate/certificates" className="btn btn-sm btn-sage">
                View Certificate
              </Link>
            </div>
          )}

          {attempt.aiAnalysis && (
            <div className="sa-subpanel p-3 mt-3">
              <div className="fw-semibold text-ink small mb-1">
                Updated Readiness: {attempt.aiAnalysis.competency_level} (
                {attempt.aiAnalysis.readiness_score}%)
              </div>
              <div className="small text-taupe">{attempt.aiAnalysis.summary}</div>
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
                  {ans.aiFeedback.matched_keywords?.length > 0 && (
                    <div className="mt-1" style={{ color: '#3B7A57' }}>
                      Matched: {ans.aiFeedback.matched_keywords.join(', ')}
                    </div>
                  )}
                  {ans.aiFeedback.missing_keywords?.length > 0 && (
                    <div className="text-taupe mt-1">
                      Missing: {ans.aiFeedback.missing_keywords.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <Link to="/candidate/assessments" className="btn btn-outline-stone">
          Back to Assessments
        </Link>
      </div>
    );
  }

  const questions = assessment?.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) =>
    Boolean(answers[q.id]?.selectedOption || answers[q.id]?.textResponse?.trim()),
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const isLowTime = secondsLeft < 120;

  return (
    <div className="mx-auto sa-reveal" style={{ maxWidth: 860 }}>
      {/* Focus Header Bar */}
      <div className="sa-card p-3 p-md-4 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h4 className="fw-bold text-ink mb-1" style={{ fontSize: '1.25rem' }}>
              {assessment?.title}
            </h4>
            <div className="small text-taupe">
              {answeredCount} of {questions.length} answered · Pass threshold {assessment?.passingScore}%
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span
              className="sa-badge px-3 py-2"
              style={{
                fontSize: '0.88rem',
                backgroundColor: isLowTime ? '#F8ECEA' : '#EFEAE0',
                color: isLowTime ? '#A64438' : '#24201C',
              }}
            >
              <Clock size={15} />
              {saved} · {formatTime(secondsLeft)}
            </span>
            <button
              type="button"
              className="btn btn-terracotta btn-sm"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="sa-meter mt-3">
          <div
            className="sa-meter-fill"
            style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
          />
        </div>

        {/* Question Jump Indicators */}
        <div className="d-flex flex-wrap gap-1 mt-3">
          {questions.map((q, idx) => {
            const isAnswered = Boolean(
              answers[q.id]?.selectedOption || answers[q.id]?.textResponse?.trim(),
            );
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className="btn btn-sm p-0 d-inline-flex align-items-center justify-content-center"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 7,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: isCurrent ? '2px solid #B5673E' : '1px solid #E4DCD0',
                  backgroundColor: isCurrent ? '#F5E8E0' : isAnswered ? '#E9F0EE' : '#FFFFFF',
                  color: isCurrent ? '#B5673E' : isAnswered ? '#385A53' : '#6E655D',
                }}
                aria-label={`Question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="sa-alert sa-alert-error mt-3 mb-0">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Instructions */}
      {assessment?.instructions && currentIndex === 0 && (
        <div className="sa-subpanel p-3 mb-3 small text-taupe">
          <strong className="text-ink">Instructions:</strong> {assessment.instructions}
        </div>
      )}

      {/* Active Question Card */}
      {currentQuestion && (
        <div className="sa-card p-4 p-md-5 mb-3">
          <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
            <div>
              <div className="small fw-semibold text-taupe mb-1">
                Question {currentIndex + 1} of {questions.length}
              </div>
              <h5 className="fw-semibold text-ink mb-0" style={{ lineHeight: 1.45 }}>
                {currentQuestion.prompt}
              </h5>
            </div>
            <StatusBadge tone="neutral">{currentQuestion.points} pts</StatusBadge>
          </div>

          {currentQuestion.type === 'MCQ' ? (
            <div className="d-flex flex-column gap-2">
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.id]?.selectedOption === opt;
                return (
                  <label key={opt} className={`sa-option-card mb-0 ${isSelected ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name={`q-${currentQuestion.id}`}
                      checked={isSelected}
                      onChange={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: { ...prev[currentQuestion.id], selectedOption: opt },
                        }))
                      }
                      className="form-check-input mt-0"
                    />
                    <span className="text-ink">{opt}</span>
                    {isSelected && (
                      <CheckCircle2 size={16} className="ms-auto text-terracotta flex-shrink-0" />
                    )}
                  </label>
                );
              })}
            </div>
          ) : (
            <div>
              <textarea
                className="form-control"
                rows={5}
                placeholder={currentQuestion.type === 'SQL' ? 'SELECT …' : 'Your response'}
                value={answers[currentQuestion.id]?.textResponse || ''}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: { ...prev[currentQuestion.id], textResponse: e.target.value },
                  }))
                }
              />
            </div>
          )}
        </div>
      )}

      {/* Prev / Next Navigation */}
      <div className="d-flex justify-content-between align-items-center mb-5">
        <button
          type="button"
          className="btn btn-outline-stone"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft size={16} />
          Previous
        </button>

        {currentIndex < questions.length - 1 ? (
          <button
            type="button"
            className="btn btn-sage"
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
          >
            Next
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-terracotta"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
          >
            Submit Assessment
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Assessment"
        message={
          unansweredCount > 0 ? (
            <>
              You have <strong className="text-ink">{unansweredCount} unanswered</strong>{' '}
              {unansweredCount === 1 ? 'question' : 'questions'}. Submit your assessment now?
            </>
          ) : (
            'All questions are answered. Submit your assessment for grading?'
          )
        }
        confirmLabel="Submit"
        loading={submitting}
        onConfirm={handleSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
