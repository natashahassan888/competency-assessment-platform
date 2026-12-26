import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ExternalLink } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Certificate } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

// Match the public validity check before showing a download.
function expired(cert: Certificate) {
  return !!cert.expiresAt && Date.parse(cert.expiresAt) <= Date.now();
}
export function MyCertificatesPage() {
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<Certificate[]>('/certificates/my')
      .then((res) => setCerts(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Certificates
        </h2>
      </div>

      {loading ? (
        <LoadingState label="Loading certificates..." />
      ) : certs.length === 0 ? (
        <div className="sa-card">
          <EmptyState
            icon={<Award size={24} />}
            title="No certificates yet"
            description="Pass any published competency assessment to automatically earn a verifiable credential."
            action={
              <Link to="/candidate/assessments" className="btn btn-terracotta btn-sm">
                Browse Assessments
              </Link>
            }
          />
        </div>
      ) : (
        <div className="row g-3">
          {certs.map((cert) => (
            <div className="col-lg-6" key={cert.id}>
              <div className="certificate-frame h-100 d-flex flex-column">
                <div className="certificate-frame-header d-flex justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <Award size={17} className="text-terracotta" />
                    <span className="fw-semibold text-ink small">{cert.competencyTier}</span>
                  </div>
                  <StatusBadge tone={cert.isRevoked || expired(cert) ? 'error' : 'success'}>
                    {cert.isRevoked ? 'Revoked' : expired(cert) ? 'Expired' : 'Verified'}
                  </StatusBadge>
                </div>

                <div className="p-4 flex-grow-1 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="fw-bold text-ink mb-3">{cert.title}</h5>
                    <dl className="certificate-kv mb-0 small">
                      <dt className="text-taupe fw-medium">Holder</dt>
                      <dd className="fw-semibold text-ink mb-0">{cert.candidate?.fullName}</dd>

                      <dt className="text-taupe fw-medium">Assessment</dt>
                      <dd className="text-ink mb-0">{cert.assessment?.title}</dd>

                      <dt className="text-taupe fw-medium">Score</dt>
                      <dd className="fw-semibold text-ink mb-0">{cert.scorePercentage}%</dd>

                      <dt className="text-taupe fw-medium">Issued</dt>
                      <dd className="text-ink mb-0">
                        {new Date(cert.issuedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </dd>

                      <dt className="text-taupe fw-medium">Certificate ID</dt>
                      <dd className="mb-0">
                        <span className="sa-code">{cert.certificateCode}</span>
                      </dd>
                    </dl>
                  </div>

                  <div className="d-flex gap-2 flex-wrap mt-4 pt-3 border-top">
                    {!cert.isRevoked && !expired(cert) && (
                      <button
                        className="btn btn-sage btn-sm"
                        onClick={async () => {
                          try {
                            const { data } = await apiClient.get('/certificates/' + cert.id + '/pdf', {
                              responseType: 'blob',
                            });
                            const a = document.createElement('a');
                            a.href = URL.createObjectURL(data);
                            a.download = cert.certificateCode + '.pdf';
                            a.click();
                            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                          } catch {
                            alert('Check certificate validity');
                          }
                        }}
                      >
                        Download PDF
                      </button>
                    )}
                    <Link
                      to={`/verify/${cert.certificateCode}`}
                      className="btn btn-sm btn-outline-stone"
                    >
                      <ExternalLink size={14} />
                      Verify Link
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
