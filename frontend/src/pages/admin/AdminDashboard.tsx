import { Study } from '../../components/Study';
import React, { useEffect, useState } from 'react';
import { Award, Briefcase, CheckCircle2, Users } from 'lucide-react';
import { apiClient } from '../../api/client';
import { EmptyState, LoadingState, StatCard, StatusBadge } from '../../components/ui';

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
    return <LoadingState label="Loading platform overview..." />;
  }

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Platform Overview
        </h2>
      </div>

      <div className="sa-card p-3 mb-3">
        <strong>Graded attempts</strong>
        <div className="d-flex gap-3 align-items-center">
          <progress max={100} value={data.assessments.passRate} />
          {data.assessments.passedAttempts} passed ·{' '}
          {data.assessments.gradedAttempts - data.assessments.passedAttempts} below threshold
        </div>
      </div>
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon={<Users size={20} strokeWidth={1.8} />}
            label="Total Users"
            value={data.users.total}
            meta={`${data.users.candidates} Candidates · ${data.users.recruiters} Orgs`}
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon={<CheckCircle2 size={20} strokeWidth={1.8} />}
            label="Pass Rate"
            value={`${data.assessments.passRate}%`}
            meta={`${data.assessments.passedAttempts} / ${data.assessments.gradedAttempts} attempts`}
            accent="sage"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon={<Award size={20} strokeWidth={1.8} />}
            label="Certificates Issued"
            value={data.certificatesIssued}
            meta="Active credentials"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            icon={<Briefcase size={20} strokeWidth={1.8} />}
            label="Active Roles"
            value={data.jobs.active}
            meta={`${data.jobs.totalApplications} applications`}
            accent="sage"
          />
        </div>
      </div>

      <div className="sa-card p-4">
        <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
          Platform Activity
        </h5>
        {data.recentAudits.length === 0 ? (
          <EmptyState title="No recent activity recorded" />
        ) : (
          <div className="table-responsive">
            <table className="sa-table">
              <thead>
                <tr>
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
                      <StatusBadge tone="terracotta">{log.action}</StatusBadge>
                    </td>
                    <td className="fw-medium text-ink">{log.entityType}</td>
                    <td className="text-taupe">{log.actor?.fullName || 'System'}</td>
                    <td className="text-taupe">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Study admin />
    </div>
  );
}
