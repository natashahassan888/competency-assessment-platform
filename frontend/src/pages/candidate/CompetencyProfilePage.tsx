import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import {
  AiCompetencyMatchResponse,
  AiRecommendationsResponse,
  CandidateCompetency,
  Competency,
} from '../../types';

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
          'Could not reach the local Sentence Transformers AI service. Ensure ai-service is running on port 8000.',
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
    setSaveMessage('Competency evidence saved. Re-running semantic matching...');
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
        <div>
          <h3 className="fw-bold text-navy mb-1">Competencies &amp; Semantic AI Analysis</h3>
          <p className="text-muted small mb-0">
            Associate your skills and experience with defined competencies, inspect Sentence Transformer (all-MiniLM-L6-v2)
            alignment scores, and view assessments recommended for your gaps.
          </p>
        </div>
        <button className="btn btn-purple" onClick={runAiAnalysis} disabled={runningAi}>
          {runningAi ? 'Analyzing Embeddings...' : 'Refresh Semantic Match'}
        </button>
      </div>

      {saveMessage && <div className="alert alert-success py-2 small">{saveMessage}</div>}
      {aiError && <div className="alert alert-warning py-2 small">{aiError}</div>}

      {/* Associate Competency Evidence Form */}
      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-bold text-navy mb-3">Associate Skills &amp; Evidence</h5>
            <form onSubmit={handleAssociate} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold text-navy">Competency</label>
                <select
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
                <label className="form-label small fw-semibold text-navy">Self-Assessed Level</label>
                <select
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
                <label className="form-label small fw-semibold text-navy">Related Skills (comma separated)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. PostgreSQL, TypeORM, Indexing"
                  value={relatedSkillsText}
                  onChange={(e) => setRelatedSkillsText(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold text-navy">Experience / Evidence Summary</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Describe concrete projects, coursework, or technical evidence..."
                  value={evidenceSummary}
                  onChange={(e) => setEvidenceSummary(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-navy" disabled={!selectedCompId}>
                Save Competency Evidence
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-bold text-navy mb-3">
              My Documented Competency Evidence ({myAssociations.length})
            </h5>
            {loading ? (
              <div className="text-muted small">Loading competency associations...</div>
            ) : myAssociations.length === 0 ? (
              <div className="text-muted small">
                No competency evidence linked yet. Use the form on the left to map your skills and experience.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {myAssociations.map((assoc) => (
                  <div className="p-3 rounded border bg-light" key={assoc.id}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="fw-bold text-navy">{assoc.competency?.name}</div>
                        <span className="badge badge-purple mt-1">{assoc.selfLevel}</span>
                      </div>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleRemoveAssociation(assoc.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <p className="small text-secondary mt-2 mb-2">{assoc.evidenceSummary}</p>
                    <div className="d-flex flex-wrap gap-1">
                      {(assoc.relatedSkills || []).map((sk) => (
                        <span key={sk} className="badge badge-navy">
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

      {/* Semantic AI Competency Match Results */}
      {matchResult && (
        <div className="sa-card p-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h5 className="fw-bold text-navy mb-1">
                Semantic Competency Match &amp; Gap Breakdown
              </h5>
              <div className="small text-muted">{matchResult.summary}</div>
            </div>
            <div className="text-end">
              <span className="badge badge-purple px-3 py-2">
                Model: {matchResult.model_name}
              </span>
              <div className="small text-navy fw-semibold mt-1">
                Mean Semantic Alignment: {matchResult.overall_alignment_score}%
              </div>
            </div>
          </div>

          <div className="row g-3">
            {[...matchResult.matched_competencies, ...matchResult.competency_gaps].map((item) => (
              <div className="col-md-6" key={item.competency_id}>
                <div className="p-3 rounded border h-100">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <div className="fw-bold text-navy">{item.competency_name}</div>
                      <small className="text-muted">{item.category}</small>
                    </div>
                    <span
                      className={`badge ${
                        item.status === 'STRONG_MATCH'
                          ? 'bg-success'
                          : item.status === 'PARTIAL_MATCH'
                            ? 'bg-warning text-dark'
                            : 'bg-danger'
                      }`}
                    >
                      {item.status.replace('_', ' ')} ({item.similarity_score}%)
                    </span>
                  </div>

                  <div className="sa-meter mb-2">
                    <div className="sa-meter-fill" style={{ width: `${item.similarity_score}%` }} />
                  </div>

                  <p className="small text-secondary mb-2">{item.explanation}</p>

                  {item.matched_evidence.length > 0 && (
                    <div className="small mb-1">
                      <strong className="text-navy">Related Evidence:</strong>{' '}
                      {item.matched_evidence.map((ev) => `${ev.label} (${ev.similarity}%)`).join(' • ')}
                    </div>
                  )}

                  {item.missing_requirements.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 mt-2">
                      {item.missing_requirements.map((req) => (
                        <span key={req} className="badge bg-danger-subtle text-danger">
                          Gap: {req}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Assessment Recommendations */}
      {recommendations && (
        <div className="sa-card p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="fw-bold text-navy mb-1">
                AI-Recommended Assessments Based on Your Gaps
              </h5>
              <small className="text-muted">
                Ranked from real published, uncompleted assessments in PostgreSQL using {recommendations.model_name}.
              </small>
            </div>
          </div>

          {recommendations.recommendations.length === 0 ? (
            <div className="text-muted small">
              {recommendations.message || 'No eligible published assessments left to recommend.'}
            </div>
          ) : (
            <div className="row g-3">
              {recommendations.recommendations.map((rec) => (
                <div className="col-md-6" key={rec.assessment_id}>
                  <div className="p-3 rounded border bg-light h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h6 className="fw-bold text-navy mb-0">{rec.title}</h6>
                        <span className="badge badge-purple">{rec.relevance_score}% Relevance</span>
                      </div>
                      <p className="small text-secondary mb-2">{rec.reason}</p>
                      {rec.matched_gaps.length > 0 && (
                        <div className="d-flex flex-wrap gap-1 mb-3">
                          {rec.matched_gaps.map((g) => (
                            <span key={g} className="badge badge-navy">
                              Targets: {g}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/candidate/assessments/${rec.assessment_id}/take`}
                      className="btn btn-sm btn-purple align-self-start"
                    >
                      Start Recommended Assessment
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
