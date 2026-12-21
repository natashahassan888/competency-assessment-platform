import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiClient } from '../../api/client';
import { User } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<User[]>('/admin/users');
      setUsers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const toggleStatus = async (user: User) => {
    await apiClient.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
    await loadUsers();
  };

  const toggleVerify = async (user: User) => {
    const current = Boolean(user.recruiterProfile?.isVerified);
    await apiClient.patch(`/admin/recruiters/${user.id}/verify`, { isVerified: !current });
    await loadUsers();
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.recruiterProfile?.companyName || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Users &amp; Organizations
        </h2>
      </div>

      <div className="sa-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-8">
            <div className="position-relative">
              <Search
                size={15}
                className="position-absolute top-50 start-0 translate-middle-y ms-3 text-taupe"
              />
              <input
                type="text"
                className="form-control ps-5"
                placeholder="Search by name, email, or organization..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by role"
            >
              <option value="ALL">All Roles</option>
              <option value="CANDIDATE">Candidates</option>
              <option value="RECRUITER">Organizations</option>
              <option value="ADMIN">Administrators</option>
            </select>
          </div>
        </div>
      </div>

      <div className="sa-card p-4">
        {loading ? (
          <LoadingState label="Loading users..." />
        ) : filtered.length === 0 ? (
          <EmptyState title="No users match your filter" />
        ) : (
          <div className="table-responsive">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Organization / Level</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td className="fw-medium text-ink">{u.fullName}</td>
                    <td className="text-taupe">{u.email}</td>
                    <td>
                      <StatusBadge tone={u.role === 'ADMIN' ? 'terracotta' : u.role === 'RECRUITER' ? 'sage' : 'neutral'}>
                        {u.role}
                      </StatusBadge>
                    </td>
                    <td>
                      <StatusBadge tone={u.isActive ? 'success' : 'error'}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </StatusBadge>
                    </td>
                    <td>
                      {u.role === 'RECRUITER' && (
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="text-ink">{u.recruiterProfile?.companyName}</span>
                          <StatusBadge tone={u.recruiterProfile?.isVerified ? 'success' : 'warning'}>
                            {u.recruiterProfile?.isVerified ? 'Verified' : 'Unverified'}
                          </StatusBadge>
                        </div>
                      )}
                      {u.role === 'CANDIDATE' && (
                        <span className="small text-taupe">
                          {u.candidateProfile?.competencyLevel || 'FOUNDATIONAL'} (
                          {Math.round(u.candidateProfile?.readinessScore || 0)}%)
                        </span>
                      )}
                      {u.role === 'ADMIN' && <span className="small text-taupe">—</span>}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        {u.role === 'RECRUITER' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-sage"
                            onClick={() => toggleVerify(u)}
                          >
                            {u.recruiterProfile?.isVerified ? 'Unverify' : 'Verify'}
                          </button>
                        )}
                        {u.role !== 'ADMIN' && (
                          <button
                            type="button"
                            className={`btn btn-sm ${u.isActive ? 'btn-outline-danger-soft' : 'btn-outline-success-soft'}`}
                            onClick={() => toggleStatus(u)}
                          >
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </div>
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
