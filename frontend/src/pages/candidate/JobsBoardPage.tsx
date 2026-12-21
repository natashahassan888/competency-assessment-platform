import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, MapPin } from 'lucide-react';
import { apiClient } from '../../api/client';
import { JobApplication, JobPosting } from '../../types';
import { EmptyState, LoadingState, StatusBadge } from '../../components/ui';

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
      setMessage(err.response?.data?.message || 'Unable to load role alignment right now.');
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
      setMessage('Application submitted.');
      await loadData();
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Unable to apply.');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Roles &amp; Alignment
        </h2>
      </div>

      {message && (
        <div className="sa-alert sa-alert-info mb-3">
          <CheckCircle2 size={16} className="flex-shrink-0 mt-1" />
          <span>{message}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading roles..." />
      ) : (
        <div className="row g-3">
          <div className="col-lg-8 d-flex flex-column gap-3">
            {jobs.length === 0 ? (
              <div className="sa-card">
                <EmptyState
                  icon={<Briefcase size={24} />}
                  title="No active roles"
                  description="Open roles published by organizations will appear here."
                />
              </div>
            ) : (
              jobs.map((job) => {
                const match = job.aiMatch;
                return (
                  <div className="sa-card p-4" key={job.id}>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <h5 className="fw-semibold text-ink mb-1" style={{ fontSize: '1.08rem' }}>
                          {job.title}
                        </h5>
                        <div className="d-flex flex-wrap align-items-center gap-2 small text-taupe">
                          <span className="fw-medium text-ink">{job.companyName}</span>
                          <span className="d-inline-flex align-items-center gap-1">
                            <MapPin size={13} />
                            {job.location}
                          </span>
                          <span>{job.employmentType.replace('_', ' ')}</span>
                          {job.salaryRange && <span>· {job.salaryRange}</span>}
                        </div>
                      </div>
                      {match && (
                        <StatusBadge tone={match.match_score >= 70 ? 'success' : 'terracotta'}>
                          {match.match_score}% match
                        </StatusBadge>
                      )}
                    </div>

                    <p className="small text-taupe my-2">{job.description}</p>

                    {match && (
                      <div className="sa-subpanel p-3 mb-3 small">
                        <div className="text-ink mb-2">{match.explanation}</div>
                        <div className="d-flex flex-wrap gap-1">
                          {match.matched_skills.map((s) => (
                            <StatusBadge key={s} tone="success">{s}</StatusBadge>
                          ))}
                          {match.missing_skills.map((s) => (
                            <StatusBadge key={s} tone="error">Missing: {s}</StatusBadge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
                      <div className="small text-taupe">
                        {job.minExperienceYears} yrs exp · Target readiness {job.minCompetencyScore}%
                      </div>
                      <div className="d-flex gap-2">
                        {job.linkedAssessmentId && (
                          <Link
                            to={`/candidate/assessments/${job.linkedAssessmentId}/take`}
                            className="btn btn-sm btn-outline-stone"
                          >
                            Take Assessment
                          </Link>
                        )}
                        {job.myApplication ? (
                          <StatusBadge tone="sage">Applied · {job.myApplication.status}</StatusBadge>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-terracotta"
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
              })
            )}
          </div>

          <div className="col-lg-4">
            <div className="sa-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-semibold text-ink mb-0" style={{ fontSize: '1.05rem' }}>
                  My Applications
                </h5>
                <StatusBadge tone="neutral">{applications.length}</StatusBadge>
              </div>
              {applications.length === 0 ? (
                <p className="small text-taupe mb-0">No applications yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-3 rounded border"
                      style={{ borderColor: '#E4DCD0', backgroundColor: '#FAF8F4' }}
                    >
                      <div className="fw-semibold text-ink small">{app.jobPosting?.title}</div>
                      <div className="text-taupe" style={{ fontSize: '0.78rem' }}>
                        {app.jobPosting?.companyName}
                      </div>
                      <div className="d-flex justify-content-between align-items-center mt-2">
                        <StatusBadge tone="terracotta">{app.matchScore}%</StatusBadge>
                        <StatusBadge tone="sage">{app.status}</StatusBadge>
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
