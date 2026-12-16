import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { JobApplication, JobPosting } from '../../types';

export function JobsBoardPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        apiClient.get<JobPosting[]>('/jobs'),
        apiClient.get<JobApplication[]>('/jobs/applications/my'),
      ]);
      const sorted = [...jobsRes.data].sort(
        (a, b) => (b.aiMatch?.match_score || 0) - (a.aiMatch?.match_score || 0),
      );
      setJobs(sorted);
      setApplications(appsRes.data);
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Unable to compute semantic alignment right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApply = async (jobId: string) => {
    setApplyingId(jobId);
    setMessage('');
    try {
      await apiClient.post(`/jobs/${jobId}/apply`, {
        coverNote: 'Applied via SkillAssess AI Competency Platform.',
      });
      setMessage('Application submitted with your competency alignment summary.');
      await loadData();
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Unable to apply');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h3 className="fw-bold text-navy mb-1">Roles &amp; Competency Alignment</h3>
        <p className="text-muted small mb-0">
          Compares your documented skills and profile against role requirements using semantic similarity. Scores
          measure skill alignment only, not hiring probability.
        </p>
      </div>

      {message && <div className="alert alert-info py-2 small">{message}</div>}

      {loading ? (
        <div className="text-center py-5 text-muted">Loading role alignments...</div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8 d-flex flex-column gap-3">
            {jobs.map((job) => {
              const match = job.aiMatch;
              return (
                <div className="sa-card p-4" key={job.id}>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <h5 className="fw-bold text-navy mb-1">{job.title}</h5>
                      <div className="small text-muted">
                        {job.companyName} • {job.location} • {job.employmentType.replace('_', ' ')}
                        {job.salaryRange ? ` • ${job.salaryRange}` : ''}
                      </div>
                    </div>
                    {match && (
                      <div className="text-end">
                        <span className="badge px-3 py-2 bg-purple-soft">
                          {match.match_score}% Skill Alignment
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="small text-secondary my-2">{job.description}</p>

                  {match && (
                    <div className="p-3 rounded bg-light border mb-3 small">
                      <div className="mb-2 text-navy">{match.explanation}</div>
                      <div className="d-flex flex-wrap gap-1">
                        {match.matched_skills.map((s) => (
                          <span key={s} className="badge bg-success-subtle text-success">
                            Matched: {s}
                          </span>
                        ))}
                        {match.missing_skills.map((s) => (
                          <span key={s} className="badge bg-danger-subtle text-danger">
                            Gap: {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
                    <div className="small text-muted">
                      Min Experience: {job.minExperienceYears} yrs • Target Readiness: {job.minCompetencyScore}%
                    </div>
                    <div className="d-flex gap-2">
                      {job.linkedAssessmentId && (
                        <Link
                          to={`/candidate/assessments/${job.linkedAssessmentId}/take`}
                          className="btn btn-sm btn-outline-navy"
                        >
                          Take Linked Assessment
                        </Link>
                      )}
                      {job.myApplication ? (
                        <span className="badge bg-success px-3 py-2 align-self-center">
                          Applied ({job.myApplication.status})
                        </span>
                      ) : (
                        <button
                          className="btn btn-sm btn-purple"
                          onClick={() => handleApply(job.id)}
                          disabled={applyingId === job.id}
                        >
                          {applyingId === job.id ? 'Submitting...' : 'Apply'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="col-lg-4">
            <div className="sa-card p-4">
              <h5 className="fw-bold text-navy mb-3">My Applications ({applications.length})</h5>
              {applications.length === 0 ? (
                <p className="small text-muted mb-0">You have not applied to any roles yet.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {applications.map((app) => (
                    <div className="p-3 rounded border bg-light" key={app.id}>
                      <div className="fw-semibold text-navy small">{app.jobPosting?.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {app.jobPosting?.companyName}
                      </div>
                      <div className="d-flex justify-content-between align-items-center mt-2">
                        <span className="badge badge-purple">{app.matchScore}% Alignment</span>
                        <span className="badge bg-navy">{app.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
