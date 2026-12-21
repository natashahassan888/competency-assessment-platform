import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Certificate } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

export function AdminCertificatesPage() {
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadCerts = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<Certificate[]>('/certificates');
      setCerts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const toggleRevoke = async (cert: Certificate) => {
    await apiClient.patch(`/certificates/${cert.id}/revoke`, { isRevoked: !cert.isRevoked });
    await loadCerts();
  };

  const filtered = certs.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.certificateCode.toLowerCase().includes(q) ||
      (c.candidate?.fullName || '').toLowerCase().includes(q) ||
      (c.assessment?.title || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Certificates
        </h2>
      </div>

      <div className="sa-card p-3 mb-4">
        <div className="position-relative">
          <Search
            size={15}
            className="position-absolute top-50 start-0 translate-middle-y ms-3 text-taupe"
          />
          <input
            type="text"
            className="form-control ps-5"
            placeholder="Search by certificate ID, holder, or assessment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="sa-card p-4">
        {loading ? (
          <LoadingState label="Loading certificates..." />
        ) : filtered.length === 0 ? (
          <EmptyState title="No certificates found" />
        ) : (
          <div className="table-responsive">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Candidate</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link
                        to={`/verify/${c.certificateCode}`}
                        className="sa-code text-decoration-none"
                      >
                        {c.certificateCode}
                      </Link>
                    </td>
                    <td className="fw-medium text-ink">{c.candidate?.fullName}</td>
                    <td className="text-taupe">{c.assessment?.title}</td>
                    <td className="fw-semibold text-ink">{c.scorePercentage}%</td>
                    <td>
                      <StatusBadge tone={c.isRevoked ? 'error' : 'success'}>
                        {c.isRevoked ? 'Revoked' : 'Active'}
                      </StatusBadge>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className={`btn btn-sm ${c.isRevoked ? 'btn-outline-success-soft' : 'btn-outline-danger-soft'}`}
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
