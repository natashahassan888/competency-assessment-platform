import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Assessment, JobApplication, JobPosting } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

const STATUS_OPTIONS = ['APPLIED', 'SHORTLISTED', 'TESTING', 'INTERVIEW', 'OFFERED', 'REJECTED'] as const;

export function ManageJobsPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('Remote');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('TypeScript, NestJS, PostgreSQL');
  const [minExp, setMinExp] = useState(1);
  const [minScore, setMinScore] = useState(65);
  const [salaryRange, setSalaryRange] = useState('');
  const [linkedAssessmentId, setLinkedAssessmentId] = useState('');

  const loadJobs = async () => {
    const [jRes, aRes] = await Promise.all([
      apiClient.get<JobPosting[]>('/jobs'),
      apiClient.get<Assessment[]>('/assessments'),
    ]);
    setJobs(jRes.data);
    setAssessments(aRes.data);
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/jobs', {
      title,
      location,
      employmentType,
      description,
      requiredSkills: skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      minExperienceYears: Number(minExp),
      minCompetencyScore: Number(minScore),
      salaryRange: salaryRange || undefined,
      linkedAssessmentId: linkedAssessmentId || undefined,
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
    await loadJobs();
  };

  const viewApplicants = async (job: JobPosting) => {
    setSelectedJob(job);
    setLoadingApps(true);
    try {
      const { data } = await apiClient.get<JobApplication[]>(`/jobs/${job.id}/applications`);
      setApplications(data);
    } finally {
      setLoadingApps(false);
    }
  };

  const updateAppStatus = async (appId: string, status: string) => {
    await apiClient.patch(`/jobs/applications/${appId}/status`, { status });
    if (selectedJob) {
      await viewApplicants(selectedJob);
    }
  };

  const toggleActive = async (job: JobPosting) => {
    await apiClient.patch(`/jobs/${job.id}`, { isActive: !job.isActive });
    await loadJobs();
  };

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Role Postings
        </h2>
        <button
          type="button"
          className={`btn btn-sm ${showForm ? 'btn-outline-stone' : 'btn-sage'}`}
          onClick={() => setShowForm((s) => !s)}
        >
          {showForm ? <X size={15} /> : <Plus size={15} />}
          {showForm ? 'Cancel' : 'New Role Posting'}
        </button>
      </div>

      {showForm && (
        <div className="sa-card p-4 mb-4">
          <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.08rem' }}>
            Create Role Posting
          </h5>
          <form onSubmit={handleCreateJob} className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Role Title</label>
              <input
                type="text"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Employment Type</label>
              <select
                className="form-select"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
              >
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">Required Skills (comma separated)</label>
              <input
                type="text"
                className="form-control"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                required
              />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                minLength={15}
                required
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Min Experience (yrs)</label>
              <input
                type="number"
                step="0.5"
                className="form-control"
                value={minExp}
                onChange={(e) => setMinExp(Number(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Min Readiness (%)</label>
              <input
                type="number"
                className="form-control"
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Salary Range</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. $80k - $110k"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Linked Assessment</label>
              <select
                className="form-select"
                value={linkedAssessmentId}
                onChange={(e) => setLinkedAssessmentId(e.target.value)}
              >
                <option value="">None</option>
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <button className="btn btn-terracotta btn-sm" type="submit">
                Publish Role
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-5 d-flex flex-column gap-3">
          {jobs.length === 0 ? (
            <div className="sa-card">
              <EmptyState title="No role postings yet" />
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className={`sa-card p-3 ${selectedJob?.id === job.id ? 'sa-card-selected' : ''}`}
              >
                <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                  <div>
                    <h6 className="fw-semibold text-ink mb-1">{job.title}</h6>
                    <div className="small text-taupe">{job.location}</div>
                  </div>
                  <StatusBadge tone={job.isActive ? 'success' : 'neutral'} dot={job.isActive}>
                    {job.isActive ? 'Active' : 'Closed'}
                  </StatusBadge>
                </div>
                <div className="d-flex flex-wrap gap-1 my-2">
                  {job.requiredSkills.map((sk) => (
                    <span key={sk} className="sa-chip">{sk}</span>
                  ))}
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-terracotta"
                    onClick={() => viewApplicants(job)}
                  >
                    Applicants ({job.applicationCount || 0})
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-stone"
                    onClick={() => toggleActive(job)}
                  >
                    {job.isActive ? 'Close' : 'Reopen'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            {!selectedJob ? (
              <EmptyState
                title="Select a role posting"
                description="Review candidates ranked by competency alignment and update application status."
              />
            ) : loadingApps ? (
              <LoadingState label="Loading applicants..." />
            ) : (
              <>
                <h5 className="fw-semibold text-ink mb-3">
                  Applicants · {selectedJob.title}
                </h5>
                {applications.length === 0 ? (
                  <EmptyState title="No applications yet" />
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {applications.map((app) => (
                      <div key={app.id} className="sa-subpanel p-3">
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                          <div>
                            <div className="fw-semibold text-ink">{app.candidate?.fullName}</div>
                            <div className="small text-taupe">
                              {app.candidate?.email} · Readiness{' '}
                              <strong className="text-ink">
                                {Math.round(app.candidate?.candidateProfile?.readinessScore || 0)}%
                              </strong>{' '}
                              ({app.candidate?.candidateProfile?.competencyLevel || 'FOUNDATIONAL'})
                            </div>
                          </div>
                          <StatusBadge tone="terracotta">{app.matchScore}% match</StatusBadge>
                        </div>

                        {app.aiMatchBreakdown && (
                          <p className="small text-taupe mt-2 mb-0">
                            {app.aiMatchBreakdown.explanation}
                          </p>
                        )}

                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-2 border-top">
                          <span className="small text-taupe">
                            Certificates: {app.candidate?.certificates?.length || 0}
                          </span>
                          <select
                            className="form-select form-select-sm w-auto"
                            value={app.status}
                            onChange={(e) => updateAppStatus(app.id, e.target.value)}
                            aria-label="Application status"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
