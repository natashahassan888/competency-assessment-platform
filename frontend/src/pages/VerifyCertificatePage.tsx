import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { StatusBadge } from '../components/ui';

interface VerificationResult {
  valid: boolean;
  isRevoked: boolean;
  certificateCode: string;
  title: string;
  candidateName: string;
  assessmentTitle: string;
  organizationName?: string;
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
      setError('No certificate matched that verification ID.');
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
    <div className="min-vh-100 sa-warm-canvas d-flex flex-column">
      {/* Top Bar */}
      <header className="sa-public-nav no-print">
        <div className="container py-3 d-flex align-items-center justify-content-between gap-3">
          <Link to="/" className="text-decoration-none">
            <BrandLogo size="md" />
          </Link>
          <div className="d-flex align-items-center gap-4">
            <span className="sa-public-nav-link active d-none d-sm-inline">Verify Certificate</span>
            <Link to="/login" className="btn btn-outline-stone btn-sm">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="container py-5 flex-grow-1">
        <div className="mx-auto sa-reveal" style={{ maxWidth: 560 }}>
          {/* Shield + Heading */}
          <div className="text-center mb-4 no-print">
            <div
              className="sa-icon-tile mx-auto mb-3"
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                backgroundColor: '#F5E8E0',
                color: '#B5673E',
              }}
            >
              <ShieldCheck size={26} strokeWidth={1.8} />
            </div>
            <h1 className="fw-bold text-ink mb-2" style={{ fontSize: '1.75rem' }}>
              Verify Certificate
            </h1>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="d-flex gap-2 mb-4 no-print">
            <input
              type="text"
              className="form-control form-control-lg"
              placeholder="Enter Certificate ID"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Certificate ID"
              style={{ fontSize: '0.95rem' }}
              required
            />
            <button
              type="submit"
              className="btn btn-terracotta px-4 flex-shrink-0"
              disabled={loading}
            >
              {loading && <Loader2 size={15} className="sa-spin" />}
              {loading ? 'Checking' : 'Verify'}
            </button>
          </form>

          {/* Error State */}
          {error && (
            <div className="sa-alert sa-alert-error" role="alert">
              <XCircle size={18} className="flex-shrink-0 mt-1" />
              <div>
                <div className="fw-semibold">Certificate Not Found</div>
                <div className="small">{error}</div>
              </div>
            </div>
          )}

          {/* Verified / Revoked Result Card */}
          {result && (
            <div className="certificate-frame sa-reveal">
              <div
                className="certificate-frame-header d-flex align-items-center justify-content-between gap-2"
                style={{
                  backgroundColor: result.valid ? '#EFEAE0' : '#F8ECEA',
                }}
              >
                <div className="d-flex align-items-center gap-2">
                  {result.valid ? (
                    <CheckCircle2 size={19} style={{ color: '#A6721A' }} />
                  ) : (
                    <AlertTriangle size={19} style={{ color: '#A64438' }} />
                  )}
                  <span className="fw-semibold text-ink">
                    {result.valid ? 'Certificate Verified' : 'Certificate Revoked'}
                  </span>
                </div>
                <StatusBadge tone={result.valid ? 'success' : 'error'}>
                  {result.valid ? 'Valid' : 'Revoked'}
                </StatusBadge>
              </div>

              <div className="p-4">
                <dl className="certificate-kv mb-0">
                  <dt className="text-taupe fw-medium">Holder</dt>
                  <dd className="fw-semibold text-ink mb-0">{result.candidateName}</dd>

                  {result.organizationName && (
                    <>
                      <dt className="text-taupe fw-medium">Organization</dt>
                      <dd className="text-ink mb-0">{result.organizationName}</dd>
                    </>
                  )}

                  <dt className="text-taupe fw-medium">Assessment</dt>
                  <dd className="text-ink mb-0">{result.assessmentTitle}</dd>

                  <dt className="text-taupe fw-medium">Score</dt>
                  <dd className="fw-semibold text-ink mb-0">{result.scorePercentage}%</dd>

                  <dt className="text-taupe fw-medium">Standing</dt>
                  <dd className="text-ink mb-0">{result.competencyTier}</dd>

                  <dt className="text-taupe fw-medium">Issue Date</dt>
                  <dd className="text-ink mb-0">
                    {new Date(result.issuedAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </dd>

                  <dt className="text-taupe fw-medium">Certificate ID</dt>
                  <dd className="mb-0">
                    <span className="sa-code">{result.certificateCode}</span>
                  </dd>
                </dl>

                <div className="d-flex justify-content-end mt-4 pt-3 border-top no-print">
                  <button
                    type="button"
                    className="btn btn-outline-stone btn-sm"
                    onClick={() => window.print()}
                  >
                    <Download size={15} />
                    Download Certificate
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <style>{`
        @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .sa-spin { animation: saSpin 0.8s linear infinite; }
      `}</style>
    </div>
  );
}
