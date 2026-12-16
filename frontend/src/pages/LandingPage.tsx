import React from 'react';
import { Link } from 'react-router-dom';
import { getDashboardPath, useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      {/* Navigation */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-navy py-3 border-bottom border-secondary border-opacity-25">
        <div className="container">
          <Link to="/" className="navbar-brand fw-bold d-flex align-items-center gap-2">
            <span
              className="rounded d-inline-flex align-items-center justify-content-center"
              style={{ width: 32, height: 32, backgroundColor: '#6d28d9' }}
            >
              <i className="bi bi-clipboard2-check text-white" />
            </span>
            <span>SkillAssess AI</span>
          </Link>
          <div className="d-flex align-items-center gap-2">
            <Link to="/verify" className="btn btn-outline-light btn-sm">
              Verify Certificate
            </Link>
            {user ? (
              <Link to={getDashboardPath(user.role)} className="btn btn-purple btn-sm">
                Open Portal
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-purple btn-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-navy py-5">
        <div className="container py-4">
          <div className="row align-items-center g-4">
            <div className="col-lg-7 sa-reveal">
              <span className="badge bg-purple-soft px-3 py-2 mb-3">
                Competency Assessment &amp; Certification Platform
              </span>
              <h1 className="h2 fw-bold text-white mb-3">
                Structured Competency Testing, Semantic Matching &amp; Verifiable Credentials
              </h1>
              <p className="text-white-50 mb-4">
                Organizations define competencies, publish structured assessments, and assign evaluations to candidates.
                Candidates map their skills and experience to competencies, discover gaps through local Sentence
                Transformer analysis, take timed tests, and earn verifiable certificates.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/register" className="btn btn-purple px-4">
                  Create Account
                </Link>
                <Link to="/login" className="btn btn-outline-light px-4">
                  Sign In to Portal
                </Link>
                <Link to="/verify" className="btn btn-outline-light px-4">
                  Verify a Certificate
                </Link>
              </div>
            </div>

            <div className="col-lg-5 sa-reveal">
              <div className="sa-card p-4 text-dark">
                <h6 className="fw-bold text-navy mb-3">Platform Workflow</h6>
                <div className="d-flex flex-column gap-3 small">
                  <div className="d-flex align-items-start gap-3">
                    <span className="badge bg-purple-soft px-2 py-1">1</span>
                    <div>
                      <div className="fw-semibold text-navy">Competency Mapping</div>
                      <div className="text-muted">
                        Candidates document skills and evidence and match them semantically against defined competencies.
                      </div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-3">
                    <span className="badge bg-purple-soft px-2 py-1">2</span>
                    <div>
                      <div className="fw-semibold text-navy">Targeted Assessment Recommendations</div>
                      <div className="text-muted">
                        Published assessments are ranked by relevance to each candidate&apos;s identified competency gaps.
                      </div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-3">
                    <span className="badge bg-purple-soft px-2 py-1">3</span>
                    <div>
                      <div className="fw-semibold text-navy">Server-Side Grading &amp; Certification</div>
                      <div className="text-muted">
                        Objective answers are graded server-side, and eligible candidates receive verifiable IDs.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Overview */}
      <section className="py-5 bg-light flex-grow-1">
        <div className="container">
          <div className="mb-4">
            <h4 className="fw-bold text-navy mb-1">Role-Based Portals</h4>
            <p className="text-muted small mb-0">
              Access is enforced with JWT authentication and backend role guards.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-md-4">
              <div className="sa-card sa-card-hover p-4 h-100">
                <h6 className="fw-bold text-navy mb-2">Candidates</h6>
                <p className="text-muted small mb-0">
                  Maintain profiles, associate skills with competencies, inspect semantic gap analysis, view
                  recommended and assigned assessments, complete timed exams, and download verified certificates.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="sa-card sa-card-hover p-4 h-100">
                <h6 className="fw-bold text-navy mb-2">Organizations &amp; Recruiters</h6>
                <p className="text-muted small mb-0">
                  Manage organization profiles, define competencies, author and publish assessments, assign tests to
                  candidates, monitor completion statuses, and review authorized candidate results.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="sa-card sa-card-hover p-4 h-100">
                <h6 className="fw-bold text-navy mb-2">Administrators</h6>
                <p className="text-muted small mb-0">
                  Manage users, verify organizations, curate competency categories and skills, audit certificate validity,
                  and inspect platform-wide activity logs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-navy py-3 text-center text-white-50 small">
        <div className="container">
          SkillAssess AI — Competency Assessment, Recruitment Testing &amp; Certification Platform
        </div>
      </footer>
    </div>
  );
}
