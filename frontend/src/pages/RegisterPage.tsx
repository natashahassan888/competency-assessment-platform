import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDashboardPath, useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'CANDIDATE' | 'RECRUITER'>('CANDIDATE');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [headline, setHeadline] = useState('');
  const [skillsInput, setSkillsInput] = useState('TypeScript, React, PostgreSQL');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const user = await register({
        email,
        password,
        fullName,
        role,
        companyName: role === 'RECRUITER' ? companyName : undefined,
        headline: role === 'CANDIDATE' ? headline : undefined,
        skills: role === 'CANDIDATE' ? skills : undefined,
      });
      navigate(getDashboardPath(user.role));
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 bg-navy d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="text-center mb-4">
              <Link to="/" className="text-decoration-none text-white fw-bold fs-4 d-inline-flex align-items-center gap-2">
                <i className="bi bi-clipboard2-check text-purple" />
                <span>SkillAssess AI</span>
              </Link>
              <p className="text-white-50 small mt-1">Create a Candidate or Organization account</p>
            </div>

            <div className="sa-card p-4 p-md-5">
              <div className="btn-group w-100 mb-4" role="group">
                <button
                  type="button"
                  className={`btn ${role === 'CANDIDATE' ? 'btn-purple' : 'btn-outline-secondary'}`}
                  onClick={() => setRole('CANDIDATE')}
                >
                  Candidate
                </button>
                <button
                  type="button"
                  className={`btn ${role === 'RECRUITER' ? 'btn-navy' : 'btn-outline-secondary'}`}
                  onClick={() => setRole('RECRUITER')}
                >
                  Organization / Recruiter
                </button>
              </div>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-navy">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-navy">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold text-navy">Password (min 6 characters)</label>
                    <input
                      type="password"
                      className="form-control"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </div>

                  {role === 'CANDIDATE' ? (
                    <>
                      <div className="col-12">
                        <label className="form-label small fw-semibold text-navy">Headline</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Full-Stack Software Developer"
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-semibold text-navy">Skills (comma separated)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={skillsInput}
                          onChange={(e) => setSkillsInput(e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-navy">Organization Name</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. TechCorp Global"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>

                <button type="submit" className="btn btn-purple w-100 py-2 mt-4" disabled={submitting}>
                  {submitting
                    ? 'Creating Account...'
                    : `Register as ${role === 'CANDIDATE' ? 'Candidate' : 'Organization'}`}
                </button>
              </form>

              <div className="text-center small text-muted mt-3">
                Already have an account?{' '}
                <Link to="/login" className="text-purple fw-semibold text-decoration-none">
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
