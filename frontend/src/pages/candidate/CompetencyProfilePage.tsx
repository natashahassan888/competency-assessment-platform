import { Study } from '../../components/Study';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import { apiClient } from '../../api/client';
import {
  AiCompetencyMatchResponse,
  AiRecommendationsResponse,
  CandidateCompetency,
  Competency,
} from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

export function CompetencyProfilePage() {
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [myAssociations, setMyAssociations] = useState<CandidateCompetency[]>([]);
  const [matchResult, setMatchResult] = useState<AiCompetencyMatchResponse | null>(null);
  const [recommendations, setRecommendations] = useState<AiRecommendationsResponse | null>(null);

  const [selectedCompId, setSelectedCompId] = useState('');
  const [selfLevel, setSelfLevel] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('INTERMEDIATE');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [relatedSkillsText, setRelatedSkillsText] = useState('');

  const [loading, setLoading] = useState(true);
  const [runningAi, setRunningAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const loadCompetencyData = async () => {
    setLoading(true);
    try {
      const [compRes, myRes] = await Promise.all([
        apiClient.get<Competency[]>('/competencies'),
        apiClient.get<CandidateCompetency[]>('/competencies/my'),
      ]);
      setCompetencies(compRes.data);
      setMyAssociations(myRes.data);
      if (compRes.data.length > 0 && !selectedCompId) {
        setSelectedCompId(compRes.data[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  const runAiAnalysis = async () => {
    setRunningAi(true);
    setAiError('');
    try {
      const [matchRes, recRes] = await Promise.all([
        apiClient.get<AiCompetencyMatchResponse>('/competencies/ai-match'),
        apiClient.get<AiRecommendationsResponse>('/competencies/ai-recommendations'),
      ]);
      setMatchResult(matchRes.data);
      setRecommendations(recRes.data);
    } catch (err: any) {
      setAiError(
        err.response?.data?.message ||
          'Could not reach the semantic AI service. Ensure ai-service is running on port 8000.',
      );
    } finally {
      setRunningAi(false);
    }
  };

  useEffect(() => {
    loadCompetencyData();
    runAiAnalysis();
  }, []);

  const handleAssociate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    await apiClient.post('/competencies/my', {
      competencyId: selectedCompId,
      selfLevel,
      evidenceSummary,
      relatedSkills: relatedSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEvidenceSummary('');
    setRelatedSkillsText('');
    setSaveMessage('Competency evidence saved.');
    await loadCompetencyData();
    await runAiAnalysis();
  };

  const handleRemoveAssociation = async (id: string) => {
    await apiClient.delete(`/competencies/my/${id}`);
    await loadCompetencyData();
    await runAiAnalysis();
  };

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Competencies &amp; AI Match
        </h2>
        <button className="btn btn-terracotta btn-sm" onClick={runAiAnalysis} disabled={runningAi}>
          <RefreshCw size={15} className={runningAi ? 'sa-spin' : ''} />
          {runningAi ? 'Analyzing...' : 'Refresh Match'}
        </button>
      </div>

      {saveMessage && (
        <div className="sa-alert sa-alert-success mb-3">
          <CheckCircle2 size={16} className="flex-shrink-0 mt-1" />
          <span>{saveMessage}</span>
        </div>
      )}
      {aiError && (
        <div className="sa-alert sa-alert-warning mb-3">
          <AlertCircle size={16} className="flex-shrink-0 mt-1" />
          <span>{aiError}</span>
        </div>
      )}

      {/* Associate Form + Documented Evidence */}
      <div className="row g-3 mb-4">
        <div className="col-lg-5">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Add Competency Evidence
            </h5>
            <form onSubmit={handleAssociate} className="d-flex flex-column gap-3">
              <div>
                <label htmlFor="comp-select" className="form-label">
                  Competency
                </label>
                <select
                  id="comp-select"
                  className="form-select"
                  value={selectedCompId}
                  onChange={(e) => setSelectedCompId(e.target.value)}
                  required
                >
                  {competencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.category?.name || 'General'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="comp-level" className="form-label">
                  Self-Assessed Level
                </label>
                <select
                  id="comp-level"
                  className="form-select"
                  value={selfLevel}
                  onChange={(e) => setSelfLevel(e.target.value as any)}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div>
                <label htmlFor="comp-skills" className="form-label">
                  Related Skills
                </label>
                <input
                  id="comp-skills"
                  type="text"
                  className="form-control"
                  placeholder="PostgreSQL, TypeORM, Indexing"
                  value={relatedSkillsText}
                  onChange={(e) => setRelatedSkillsText(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="comp-evidence" className="form-label">
                  Evidence Summary
                </label>
                <textarea
                  id="comp-evidence"
                  className="form-control"
                  rows={3}
                  placeholder="Projects, coursework, or technical evidence..."
                  value={evidenceSummary}
                  onChange={(e) => setEvidenceSummary(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-sage align-self-start" disabled={!selectedCompId}>
                Save Evidence
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-semibold text-ink mb-0" style={{ fontSize: '1.05rem' }}>
                Documented Evidence
              </h5>
              <StatusBadge tone="neutral">{myAssociations.length}</StatusBadge>
            </div>
            {loading ? (
              <LoadingState label="Loading evidence..." />
            ) : myAssociations.length === 0 ? (
              <EmptyState
                title="No evidence linked yet"
                description="Use the form to map your skills and experience to competencies."
              />
            ) : (
              <div className="d-flex flex-column gap-3">
                {myAssociations.map((assoc) => (
                  <div
                    key={assoc.id}
                    className="p-3 rounded border"
                    style={{ borderColor: '#E4DCD0', backgroundColor: '#FAF8F4' }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="fw-semibold text-ink">{assoc.competency?.name}</div>
                        <StatusBadge tone="sage" className="mt-1">
                          {assoc.selfLevel}
                        </StatusBadge>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger-soft"
                        onClick={() => handleRemoveAssociation(assoc.id)}
                        aria-label={`Remove ${assoc.competency?.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p className="small text-taupe mt-2 mb-2">{assoc.evidenceSummary}</p>
                    <div className="d-flex flex-wrap gap-1">
                      {(assoc.relatedSkills || []).map((sk) => (
                        <span key={sk} className="sa-chip">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Semantic Match Breakdown */}
      {matchResult && (
        <div className="sa-card p-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <h5 className="fw-semibold text-ink mb-1" style={{ fontSize: '1.05rem' }}>
                Competency Alignment &amp; Gaps
              </h5>
              <div className="small text-taupe">{matchResult.summary}</div>
            </div>
            <div className="text-sm-end">
              <div className="fw-semibold text-ink">
                Alignment:{' '}
                <span className="text-terracotta">{matchResult.overall_alignment_score}%</span>
              </div>
              <div className="text-taupe" style={{ fontSize: '0.76rem' }}>
                {matchResult.model_name}
              </div>
            </div>
          </div>

          <div className="row g-3">
            {[...matchResult.matched_competencies, ...matchResult.competency_gaps].map((item) => (
              <div className="col-md-6" key={item.competency_id}>
                <div className="p-3 rounded border h-100" style={{ borderColor: '#E4DCD0' }}>
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <div className="fw-semibold text-ink">{item.competency_name}</div>
                      <small className="text-taupe">{item.category}</small>
                    </div>
                    <StatusBadge
                      tone={
                        item.status === 'STRONG_MATCH'
                          ? 'success'
                          : item.status === 'PARTIAL_MATCH'
                            ? 'warning'
                            : 'error'
                      }
                    >
                      {item.similarity_score}%
                    </StatusBadge>
                  </div>

                  <div className="sa-meter mb-2">
                    <div
                      className={`sa-meter-fill ${item.status === 'STRONG_MATCH' ? 'sage' : ''}`}
                      style={{ width: `${item.similarity_score}%` }}
                    />
                  </div>

                  <p className="small text-taupe mb-2">{item.explanation}</p>

                  {item.matched_evidence.length > 0 && (
                    <div className="small mb-2 text-ink">
                      <span className="fw-semibold">Evidence:</span>{' '}
                      <span className="text-taupe">
                        {item.matched_evidence
                          .map((ev) => `${ev.label} (${ev.similarity}%)`)
                          .join(' · ')}
                      </span>
                    </div>
                  )}

                  {item.missing_requirements.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {item.missing_requirements.map((req) => (
                        <StatusBadge key={req} tone="error">
                          {req}
                        </StatusBadge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Assessments */}
      {recommendations && (
        <div className="sa-card p-4">
          <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
            Recommended Assessments
          </h5>
          {recommendations.recommendations.length === 0 ? (
            <EmptyState
              title="No remaining recommendations"
              description={
                recommendations.message || 'No eligible published assessments left to recommend.'
              }
            />
          ) : (
            <div className="row g-3">
              {recommendations.recommendations.map((rec) => (
                <div className="col-md-6" key={rec.assessment_id}>
                  <div
                    className="p-3 rounded border h-100 d-flex flex-column justify-content-between"
                    style={{ borderColor: '#E4DCD0', backgroundColor: '#FAF8F4' }}
                  >
                    <div>
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h6 className="fw-semibold text-ink mb-0">{rec.title}</h6>
                        <StatusBadge tone="terracotta">{rec.relevance_score}%</StatusBadge>
                      </div>
                      <p className="small text-taupe mb-2">{rec.reason}</p>
                      {rec.matched_gaps.length > 0 && (
                        <div className="d-flex flex-wrap gap-1 mb-3">
                          {rec.matched_gaps.map((g) => (
                            <span key={g} className="sa-chip">
                              {g}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/candidate/assessments/${rec.assessment_id}/take`}
                      className="btn btn-sm btn-terracotta align-self-start"
                    >
                      Start Assessment
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .sa-spin { animation: saSpin 0.8s linear infinite; }
      `}</style>
      <Study />
    </div>
  );
}
