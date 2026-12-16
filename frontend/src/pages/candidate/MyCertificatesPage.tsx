import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { Certificate } from '../../types';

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
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 no-print">
        <div>
          <h3 className="fw-bold text-navy mb-1">My Verified Certificates</h3>
          <p className="text-muted small mb-0">
            Share your verification code with employers or print an official competency credential.
          </p>
        </div>
        {certs.length > 0 && (
          <button className="btn btn-outline-navy" onClick={() => window.print()}>
            <i className="bi bi-printer me-2" />
            Print Page
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-5 text-muted">Loading certificates...</div>
      ) : certs.length === 0 ? (
        <div className="sa-card p-5 text-center">
          <i className="bi bi-award fs-1 text-purple mb-2 d-block" />
          <h5 className="fw-bold text-navy">No Certificates Yet</h5>
          <p className="text-muted small">Pass any published competency assessment to automatically earn one.</p>
          <Link to="/candidate/assessments" className="btn btn-purple">
            Browse Assessments
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {certs.map((cert) => (
            <div className="col-lg-6" key={cert.id}>
              <div className="certificate-frame p-4 p-md-5 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="badge badge-purple">{cert.competencyTier}</span>
                    <span className={`badge ${cert.isRevoked ? 'bg-danger' : 'bg-success'}`}>
                      {cert.isRevoked ? 'REVOKED' : 'VERIFIED'}
                    </span>
                  </div>
                  <small className="text-uppercase text-muted fw-semibold">Certificate of Competency</small>
                  <h4 className="fw-bold text-navy mt-1 mb-2">{cert.title}</h4>
                  <p className="small text-muted mb-3">
                    Awarded to <strong className="text-navy">{cert.candidate?.fullName}</strong> for achieving{' '}
                    <strong className="text-purple">{cert.scorePercentage}%</strong> on{' '}
                    {cert.assessment?.title}.
                  </p>
                </div>

                <div className="border-top pt-3 d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                  <div>
                    <div className="text-muted">Code: <code>{cert.certificateCode}</code></div>
                    <div className="text-muted">Issued: {new Date(cert.issuedAt).toLocaleDateString()}</div>
                  </div>
                  <Link
                    to={`/verify/${cert.certificateCode}`}
                    className="btn btn-sm btn-outline-purple no-print"
                  >
                    Public Verification Link
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
