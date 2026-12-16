import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Assessment, Certificate, JobPosting } from '../../types';

export function RecruiterDashboard() {
  const { user, refreshProfile } = useAuth();
  const recProfile = user?.recruiterProfile;

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [orgCerts, setOrgCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  const [companyName, setCompanyName] = useState(recProfile?.companyName || '');
  const [companyWebsite, setCompanyWebsite] = useState(recProfile?.companyWebsite || '');
  const [industry, setIndustry] = useState(recProfile?.industry || '');
  const [department, setDepartment] = useState(recProfile?.department || '');
  const [profileSaved, setProfileSaved] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get<JobPosting[]>('/jobs'),
      apiClient.get<Assessment[]>('/assessments'),
      apiClient.get<Certificate[]>('/certificates/organization'),
    ])
      .then(([jRes, aRes, cRes]) => {
        setJobs(jRes.data);
        setAssessments(aRes.data);
        setOrgCerts(cRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveOrgProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved('');
    await apiClient.patch('/auth/profile', {
      companyName,
      companyWebsite,
      industry,
      department,
    });
    await refreshProfile();
    setProfileSaved('Organization profile saved.');
  };

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h3 className="fw-bold text-navy mb-0">{recProfile?.companyName || 'Organization Hub'}</h3>
            {recProfile?.isVerified ? (
              <span className="badge bg-success">Verified Organization</span>
            ) : (
              <span className="badge bg-warning text-dark">Pending Admin Verification</span>
            )}
          </div>
          <p className="text-muted small mb-0 mt-1">
            Manage organization details, author and assign competency assessments, and monitor issued certificates.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/recruiter/assessments" className="btn btn-purple">
            Assessments &amp; Assignments
          </Link>
          <Link to="/recruiter/jobs" className="btn btn-outline-navy">
            Role Postings
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Assessments Available</div>
            <div className="fs-2 fw-bold text-navy">{assessments.length}</div>
            <div className="small text-muted">
              Published: {assessments.filter((a) => a.isPublished).length}
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Issued Certificates (Your Tests)</div>
            <div className="fs-2 fw-bold text-purple">{orgCerts.length}</div>
            <div className="small text-muted">Earned by passing candidates</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="sa-card p-3">
            <div className="small text-muted fw-semibold">Active Role Postings</div>
            <div className="fs-2 fw-bold text-navy">{jobs.filter((j) => j.isActive).length}</div>
            <div className="small text-muted">Total roles: {jobs.length}</div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Organization Profile Editor */}
        <div className="col-lg-5">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-bold text-navy mb-3">Organization Profile</h5>
            {profileSaved && <div className="alert alert-success py-2 small">{profileSaved}</div>}
            <form onSubmit={handleSaveOrgProfile} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold text-navy">Organization Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label small fw-semibold text-navy">Website</label>
                <input
                  type="url"
                  className="form-control"
                  value={companyWebsite}
                  onChange={(e) => setCompanyWebsite(e.target.value)}
                />
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold text-navy">Industry</label>
                  <input
                    type="text"
                    className="form-control"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold text-navy">Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-navy align-self-start">
                Save Organization Profile
              </button>
            </form>
          </div>
        </div>

        {/* Certificates earned on Org Assessments */}
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            <h5 className="fw-bold text-navy mb-3">Certificates Earned on Organization Assessments</h5>
            {loading ? (
              <div className="text-muted small">Loading...</div>
            ) : orgCerts.length === 0 ? (
              <div className="text-muted small">No candidates have earned certificates on your assessments yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead>
                    <tr className="text-muted">
                      <th>Code</th>
                      <th>Candidate</th>
                      <th>Assessment</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgCerts.map((cert) => (
                      <tr key={cert.id}>
                        <td>
                          <Link to={`/verify/${cert.certificateCode}`} className="text-purple fw-semibold">
                            {cert.certificateCode}
                          </Link>
                        </td>
                        <td className="fw-semibold text-navy">{cert.candidate?.fullName}</td>
                        <td>{cert.assessment?.title}</td>
                        <td>{cert.scorePercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
