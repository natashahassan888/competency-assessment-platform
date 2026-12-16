import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

interface AnalyticsData {
  users: { total: number; candidates: number; recruiters: number; admins: number };
  assessments: { total: number; gradedAttempts: number; passedAttempts: number; passRate: number };
  certificatesIssued: number;
  jobs: { active: number; totalApplications: number };
  recentAudits: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor?: { fullName: string; email: string };
  }>;
}

export function AdminDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    apiClient.get<AnalyticsData>('/admin/analytics').then((res) => setData(res.data));
  }, []);

  if (!data) {
    return <div className="py-5 text-center text-muted">Loading platform analytics...</div>;
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold text-navy mb-1">Administrator Platform Overview</h3>
        <p className="text-muted small mb-0">Real-time governance metrics, pass rates, and audit trail.</p>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Total Users</div>
            <div className="fs-2 fw-bold text-navy">{data.users.total}</div>
            <div className="small text-muted">
              {data.users.candidates} Candidates • {data.users.recruiters} Recruiters
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Assessment Pass Rate</div>
            <div className="fs-2 fw-bold text-purple">{data.assessments.passRate}%</div>
            <div className="small text-muted">
              {data.assessments.passedAttempts} / {data.assessments.gradedAttempts} attempts
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Active Certificates</div>
            <div className="fs-2 fw-bold text-navy">{data.certificatesIssued}</div>
            <div className="small text-muted">Verifiable credentials</div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Recruitment Pipeline</div>
            <div className="fs-2 fw-bold text-navy">{data.jobs.active}</div>
            <div className="small text-muted">{data.jobs.totalApplications} total applications</div>
          </div>
        </div>
      </div>

      <div className="sa-card p-4">
        <h5 className="fw-bold text-navy mb-3">Recent Platform Audit Logs</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr className="text-muted">
                <th>Action</th>
                <th>Entity</th>
                <th>Actor</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {data.recentAudits.map((log) => (
                <tr key={log.id}>
                  <td>
                    <span className="badge badge-purple">{log.action}</span>
                  </td>
                  <td className="fw-semibold text-navy">{log.entityType}</td>
                  <td>{log.actor?.fullName || 'System'}</td>
                  <td className="text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
