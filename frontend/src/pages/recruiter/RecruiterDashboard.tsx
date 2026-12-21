import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  Plus,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Assessment, Certificate, JobPosting } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

export function RecruiterDashboard() {
  const { user, refreshProfile } = useAuth();
  const recProfile = user?.recruiterProfile;

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [orgCerts, setOrgCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  const [showProfileForm, setShowProfileForm] = useState(false);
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

  const activeJobs = jobs.filter((j) => j.isActive);
  const publishedCount = assessments.filter((a) => a.isPublished).length;

  return (
    <div className="sa-reveal">
      {/* Organization Header Banner */}
      <div className="sa-card p-3 p-md-4 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div className="d-flex align-items-center gap-3">
          <div
            className="sa-icon-tile"
            style={{ width: 46, height: 46, backgroundColor: '#F5E8E0', color: '#B5673E' }}
          >
            <Building2 size={22} strokeWidth={1.8} />
          </div>
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.35rem' }}>
                {recProfile?.companyName || 'Organization Hub'}
              </h2>
              {recProfile?.isVerified ? (
                <StatusBadge tone="success">Verified</StatusBadge>
              ) : (
                <StatusBadge tone="warning">Pending Verification</StatusBadge>
              )}
            </div>
            {(recProfile?.industry || recProfile?.department) && (
              <div className="small text-taupe mt-1">
                {[recProfile?.industry, recProfile?.department].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-stone btn-sm"
            onClick={() => setShowProfileForm((v) => !v)}
          >
            {showProfileForm ? 'Hide Profile' : 'Edit Profile'}
          </button>
          <Link to="/recruiter/assessments" className="btn btn-sage btn-sm">
            <Plus size={15} />
            Create Assessment
          </Link>
        </div>
      </div>

      {/* Collapsible Organization Profile Editor */}
      {showProfileForm && (
        <div className="sa-card p-4 mb-4">
          <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
            Organization Profile
          </h5>
          {profileSaved && (
            <div className="sa-alert sa-alert-success mb-3">
              <CheckCircle2 size={16} />
              <span>{profileSaved}</span>
            </div>
          )}
          <form onSubmit={handleSaveOrgProfile} className="row g-3">
            <div className="col-md-6">
              <label htmlFor="org-name" className="form-label">Organization Name</label>
              <input
                id="org-name"
                type="text"
                className="form-control"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="org-web" className="form-label">Website</label>
              <input
                id="org-web"
                type="url"
                className="form-control"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                placeholder="https://"
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="org-industry" className="form-label">Industry</label>
              <input
                id="org-industry"
                type="text"
                className="form-control"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="org-dept" className="form-label">Department</label>
              <input
                id="org-dept"
                type="text"
                className="form-control"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-sage btn-sm">
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3 Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <FileText size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Assessments Available</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {assessments.length}
              </div>
              <div className="text-taupe mt-1" style={{ fontSize: '0.76rem' }}>
                Published: {publishedCount}
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <Award size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Certificates Issued</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {orgCerts.length}
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
            <div className="sa-icon-tile" style={{ backgroundColor: '#F5E8E0', color: '#B5673E' }}>
              <Briefcase size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="small text-taupe fw-medium">Active Role Postings</div>
              <div className="fw-bold text-ink lh-1 mt-1" style={{ fontSize: '1.65rem' }}>
                {activeJobs.length}
              </div>
              <div className="text-taupe mt-1" style={{ fontSize: '0.76rem' }}>
                Total roles: {jobs.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2 Columns */}
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Certificates Issued
            </h5>
            {loading ? (
              <LoadingState label="Loading certificates..." />
            ) : orgCerts.length === 0 ? (
              <EmptyState
                title="No certificates issued yet"
                description="Certificates earned by candidates passing your assessments will appear here."
              />
            ) : (
              <>
                <div className="table-responsive flex-grow-1">
                  <table className="sa-table">
                    <thead>
                      <tr>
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
                            <Link
                              to={`/verify/${cert.certificateCode}`}
                              className="sa-code text-decoration-none"
                            >
                              {cert.certificateCode}
                            </Link>
                          </td>
                          <td className="fw-medium text-ink">{cert.candidate?.fullName}</td>
                          <td className="text-taupe">{cert.assessment?.title}</td>
                          <td className="fw-semibold text-ink">{cert.scorePercentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pt-3 border-top mt-2">
                  <Link
                    to="/recruiter/assessments"
                    className="small fw-semibold text-ink text-decoration-none d-inline-flex align-items-center gap-1"
                  >
                    View Assessments &amp; Assignments
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="sa-card p-4 h-100 d-flex flex-column">
            <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
              Active Role Postings
            </h5>
            {loading ? (
              <LoadingState label="Loading roles..." />
            ) : activeJobs.length === 0 ? (
              <EmptyState
                title="No active role postings"
                description="Create a role posting to start matching candidates."
              />
            ) : (
              <>
                <div className="d-flex flex-column gap-3 flex-grow-1">
                  {activeJobs.slice(0, 5).map((job) => (
                    <div
                      key={job.id}
                      className="pb-2 border-bottom"
                      style={{ borderColor: '#EFEAE0' }}
                    >
                      <div className="fw-semibold text-ink small">{job.title}</div>
                      <div className="d-flex align-items-center gap-2 mt-1">
                        <StatusBadge tone="success" dot>Active</StatusBadge>
                        <span className="text-taupe" style={{ fontSize: '0.78rem' }}>
                          {job.applicationCount || 0} applicants
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-3 mt-2">
                  <Link
                    to="/recruiter/jobs"
                    className="small fw-semibold text-ink text-decoration-none d-inline-flex align-items-center gap-1"
                  >
                    Manage Roles
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
