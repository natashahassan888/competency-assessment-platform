import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDashboardPath, useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(getDashboardPath(user.role));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-vh-100 bg-navy d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="text-center mb-4">
              <Link to="/" className="text-decoration-none text-white fw-bold fs-4 d-inline-flex align-items-center gap-2">
                <i className="bi bi-clipboard2-check text-purple" />
                <span>SkillAssess AI</span>
              </Link>
              <p className="text-white-50 small mt-1">Sign in to your competency assessment workspace</p>
            </div>

            <div className="sa-card p-4 p-md-5">
              <h4 className="fw-bold text-navy mb-3">Sign In</h4>

              {error && (
                <div className="alert alert-danger py-2 small" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-navy">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-navy">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                  />
                </div>

                <button type="submit" className="btn btn-purple w-100 py-2" disabled={submitting}>
                  {submitting ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <hr className="my-4" />

              <div className="mb-3">
                <div className="small fw-semibold text-muted mb-2">Seeded Development Accounts:</div>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-purple"
                    onClick={() => fillDemo('candidate@skillassess.ai', 'Candidate@12345')}
                  >
                    Candidate
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-navy"
                    onClick={() => fillDemo('recruiter@techcorp.io', 'Recruiter@12345')}
                  >
                    Organization
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => fillDemo('admin@skillassess.ai', 'Admin@12345')}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <div className="text-center small text-muted mt-3">
                New to SkillAssess AI?{' '}
                <Link to="/register" className="text-purple fw-semibold text-decoration-none">
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
