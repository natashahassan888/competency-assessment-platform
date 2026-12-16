import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { Assessment, JobApplication, JobPosting } from '../../types';

const STATUS_OPTIONS = ['APPLIED', 'SHORTLISTED', 'TESTING', 'INTERVIEW', 'OFFERED', 'REJECTED'] as const;

export function ManageJobsPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  // Form state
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
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold text-navy mb-1">Job Postings &amp; AI Applicant Ranking</h3>
          <p className="text-muted small mb-0">Create roles and inspect applicants ranked by Scikit-learn match score.</p>
        </div>
        <button className="btn btn-purple" onClick={() => setShowForm((s) => !s)}>
          <i className={`bi ${showForm ? 'bi-x-lg' : 'bi-plus-lg'} me-1`} />
          {showForm ? 'Cancel' : 'Post New Job'}
        </button>
      </div>

      {showForm && (
        <div className="sa-card p-4 mb-4">
          <h5 className="fw-bold text-navy mb-3">Create New Job Posting</h5>
          <form onSubmit={handleCreateJob} className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Job Title</label>
              <input
                type="text"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Location</label>
              <input
                type="text"
                className="form-control"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Employment Type</label>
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
              <label className="form-label small fw-semibold">Required Skills (comma separated)</label>
              <input
                type="text"
                className="form-control"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                required
              />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Role Description</label>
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
              <label className="form-label small fw-semibold">Min Experience (yrs)</label>
              <input
                type="number"
                step="0.5"
                className="form-control"
                value={minExp}
                onChange={(e) => setMinExp(Number(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Min Readiness (%)</label>
              <input
                type="number"
                className="form-control"
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Salary Range</label>
              <input
                type="text"
                className="form-control"
                placeholder="$80k - $110k"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Linked Assessment</label>
              <select
                className="form-select"
                value={linkedAssessmentId}
                onChange={(e) => setLinkedAssessmentId(e.target.value)}
              >
                <option value="">None</option>
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <button className="btn btn-purple" type="submit">
                Publish Job
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-5 d-flex flex-column gap-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className={`sa-card p-3 ${selectedJob?.id === job.id ? 'border-primary border-2' : ''}`}
            >
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <h6 className="fw-bold text-navy mb-1">{job.title}</h6>
                  <div className="small text-muted">{job.location} • {job.requiredSkills.join(', ')}</div>
                </div>
                <span className={`badge ${job.isActive ? 'bg-success' : 'bg-secondary'}`}>
                  {job.isActive ? 'Active' : 'Closed'}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mt-3">
                <button className="btn btn-sm btn-purple" onClick={() => viewApplicants(job)}>
                  View Ranked Applicants ({job.applicationCount || 0})
                </button>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => toggleActive(job)}>
                  {job.isActive ? 'Close' : 'Reopen'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            {!selectedJob ? (
              <div className="text-center text-muted py-5">
                Select a job on the left to review AI-ranked candidates.
              </div>
            ) : loadingApps ? (
              <div className="text-muted">Loading ranked candidates...</div>
            ) : (
              <>
                <h5 className="fw-bold text-navy mb-3">
                  Ranked Applicants for {selectedJob.title}
                </h5>
                {applications.length === 0 ? (
                  <div className="text-muted small">No applications received yet.</div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {applications.map((app) => (
                      <div className="p-3 rounded-3 border bg-light" key={app.id}>
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                          <div>
                            <div className="fw-bold text-navy">{app.candidate?.fullName}</div>
                            <div className="small text-muted">
                              {app.candidate?.email} • Readiness:{' '}
                              <strong>{Math.round(app.candidate?.candidateProfile?.readinessScore || 0)}%</strong> (
                              {app.candidate?.candidateProfile?.competencyLevel || 'FOUNDATIONAL'})
                            </div>
                          </div>
                          <span className="badge bg-purple-soft fs-6">{app.matchScore}% AI Fit</span>
                        </div>

                        {app.aiMatchBreakdown && (
                          <div className="small mt-2">
                            <div className="text-muted">{app.aiMatchBreakdown.explanation}</div>
                          </div>
                        )}

                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-2 border-top">
                          <span className="small text-muted">
                            Certificates: {app.candidate?.certificates?.length || 0}
                          </span>
                          <select
                            className="form-select form-select-sm w-auto"
                            value={app.status}
                            onChange={(e) => updateAppStatus(app.id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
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
