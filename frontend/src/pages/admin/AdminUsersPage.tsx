import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { User } from '../../types';

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  const loadUsers = async () => {
    const { data } = await apiClient.get<User[]>('/admin/users');
    setUsers(data);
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

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold text-navy mb-1">Users &amp; Recruiter Verification</h3>
        <p className="text-muted small mb-0">Activate or suspend accounts and verify hiring organizations.</p>
      </div>

      <div className="sa-card p-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr className="text-muted">
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Organization / Level</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="fw-semibold text-navy">{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="badge badge-navy">{u.role}</span>
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? 'bg-success' : 'bg-danger'}`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    {u.role === 'RECRUITER' && (
                      <div>
                        <span>{u.recruiterProfile?.companyName}</span>{' '}
                        <span
                          className={`badge ms-1 ${
                            u.recruiterProfile?.isVerified ? 'bg-success' : 'bg-warning text-dark'
                          }`}
                        >
                          {u.recruiterProfile?.isVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </div>
                    )}
                    {u.role === 'CANDIDATE' && (
                      <span>
                        {u.candidateProfile?.competencyLevel || 'FOUNDATIONAL'} (
                        {Math.round(u.candidateProfile?.readinessScore || 0)}%)
                      </span>
                    )}
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      {u.role === 'RECRUITER' && (
                        <button
                          className="btn btn-sm btn-outline-purple"
                          onClick={() => toggleVerify(u)}
                        >
                          {u.recruiterProfile?.isVerified ? 'Unverify' : 'Verify Recruiter'}
                        </button>
                      )}
                      {u.role !== 'ADMIN' && (
                        <button
                          className={`btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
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
      </div>
    </div>
  );
}
