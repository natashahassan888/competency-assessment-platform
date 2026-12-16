import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { Certificate } from '../../types';

export function AdminCertificatesPage() {
  const [certs, setCerts] = useState<Certificate[]>([]);

  const loadCerts = async () => {
    const { data } = await apiClient.get<Certificate[]>('/certificates');
    setCerts(data);
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const toggleRevoke = async (cert: Certificate) => {
    await apiClient.patch(`/certificates/${cert.id}/revoke`, { isRevoked: !cert.isRevoked });
    await loadCerts();
  };

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold text-navy mb-1">Certificate Governance</h3>
        <p className="text-muted small mb-0">Inspect issued credentials and revoke or restore authenticity.</p>
      </div>

      <div className="sa-card p-4">
        {certs.length === 0 ? (
          <div className="text-muted small">No certificates have been issued yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead>
                <tr className="text-muted">
                  <th>Code</th>
                  <th>Candidate</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/verify/${c.certificateCode}`} className="fw-semibold text-purple">
                        {c.certificateCode}
                      </Link>
                    </td>
                    <td className="fw-semibold text-navy">{c.candidate?.fullName}</td>
                    <td>{c.assessment?.title}</td>
                    <td>{c.scorePercentage}%</td>
                    <td>
                      <span className={`badge ${c.isRevoked ? 'bg-danger' : 'bg-success'}`}>
                        {c.isRevoked ? 'Revoked' : 'Active'}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        className={`btn btn-sm ${c.isRevoked ? 'btn-outline-success' : 'btn-outline-danger'}`}
                        onClick={() => toggleRevoke(c)}
                      >
                        {c.isRevoked ? 'Restore' : 'Revoke'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
