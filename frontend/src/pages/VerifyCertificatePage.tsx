import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';

interface VerificationResult {
  valid: boolean;
  isRevoked: boolean;
  certificateCode: string;
  title: string;
  candidateName: string;
  assessmentTitle: string;
  scorePercentage: number;
  competencyTier: string;
  issuedAt: string;
}

export function VerifyCertificatePage() {
  const { code: routeCode } = useParams();
  const [code, setCode] = useState(routeCode || '');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (targetCode: string) => {
    if (!targetCode.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await apiClient.get<VerificationResult>(
        `/certificates/verify/${encodeURIComponent(targetCode.trim())}`,
      );
      setResult(data);
    } catch {
      setError('No certificate matched that verification code.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      lookup(routeCode);
    }
  }, [routeCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookup(code);
  };

  return (
    <div className="min-vh-100 bg-light d-flex flex-column">
      <nav className="navbar navbar-dark bg-navy py-3">
        <div className="container">
          <Link to="/" className="navbar-brand fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-clipboard2-check text-purple" />
            <span>SkillAssess AI</span>
          </Link>
          <Link to="/login" className="btn btn-outline-light btn-sm">
            Portal Login
          </Link>
        </div>
      </nav>

      <div className="container py-5 flex-grow-1">
        <div className="row justify-content-center">
          <div className="col-lg-7">
            <div className="sa-card p-4 p-md-5 mb-4">
              <div className="text-center mb-4">
                <span className="badge bg-purple-soft px-3 py-2 rounded-pill mb-2">
                  <i className="bi bi-shield-check me-1" />
                  Credential Verification Registry
                </span>
                <h3 className="fw-bold text-navy">Verify a SkillAssess AI Certificate</h3>
                <p className="text-muted small">
                  Enter the certificate ID (e.g., <code>SA-2026-XXXXXXXX</code>) to validate authenticity.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="input-group input-group-lg">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter Certificate Code (SA-2026-...)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
                <button className="btn btn-purple px-4" type="submit" disabled={loading}>
                  {loading ? 'Checking...' : 'Verify'}
                </button>
              </form>

              {error && <div className="alert alert-warning mt-4 mb-0">{error}</div>}
            </div>

            {result && (
              <div className="certificate-frame p-4 p-md-5 shadow-sm">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-4">
                  <div>
                    <small className="text-uppercase fw-bold text-purple">SkillAssess AI Verified Credential</small>
                    <h4 className="fw-bold text-navy mb-0 mt-1">{result.title}</h4>
                  </div>
                  <span
                    className={`badge fs-6 px-3 py-2 ${
                      result.valid ? 'bg-success' : 'bg-danger'
                    }`}
                  >
                    {result.valid ? 'VALID & ACTIVE' : 'REVOKED'}
                  </span>
                </div>

                <div className="row g-3 border-top border-bottom py-3 my-3">
                  <div className="col-sm-6">
                    <div className="small text-muted">Awarded To</div>
                    <div className="fw-bold text-navy fs-5">{result.candidateName}</div>
                  </div>
                  <div className="col-sm-6">
                    <div className="small text-muted">Assessment</div>
                    <div className="fw-semibold text-navy">{result.assessmentTitle}</div>
                  </div>
                  <div className="col-sm-4">
                    <div className="small text-muted">Score</div>
                    <div className="fw-bold text-purple">{result.scorePercentage}%</div>
                  </div>
                  <div className="col-sm-4">
                    <div className="small text-muted">Standing</div>
                    <div className="fw-bold text-navy">{result.competencyTier}</div>
                  </div>
                  <div className="col-sm-4">
                    <div className="small text-muted">Issued Date</div>
                    <div className="fw-semibold">{new Date(result.issuedAt).toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center small text-muted">
                  <span>Certificate ID: <code>{result.certificateCode}</code></span>
                  <button className="btn btn-sm btn-outline-navy no-print" onClick={() => window.print()}>
                    <i className="bi bi-printer me-1" /> Print Verification
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
