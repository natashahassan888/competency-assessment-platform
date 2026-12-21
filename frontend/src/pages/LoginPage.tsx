import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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

  return (
    <div className="min-vh-100 sa-warm-canvas d-flex flex-column justify-content-center align-items-center p-3 py-5">
      <div className="w-100 sa-reveal" style={{ maxWidth: 420 }}>
        <div className="text-center mb-4">
          <Link to="/" className="text-decoration-none d-inline-block">
            <BrandLogo size="lg" />
          </Link>
        </div>

        <div className="sa-auth-card p-4 p-md-5">
          <h1 className="fw-bold text-ink mb-4" style={{ fontSize: '1.5rem' }}>
            Sign In
          </h1>

          {error && (
            <div className="sa-alert sa-alert-error mb-3" role="alert">
              <AlertCircle size={16} className="flex-shrink-0 mt-1" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <div>
              <label htmlFor="login-email" className="form-label">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="form-label">
                Password
              </label>
              <div className="position-relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control pe-5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="btn btn-sm position-absolute top-50 end-0 translate-middle-y me-1 p-1 border-0 bg-transparent text-taupe"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between pt-1">
              <label className="form-check d-inline-flex align-items-center gap-2 mb-0 small text-taupe" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  className="form-check-input mt-0"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-terracotta w-100 py-2 mt-1"
              disabled={submitting}
            >
              {submitting && <Loader2 size={16} className="sa-spin" />}
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="text-center small text-taupe mt-4">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="fw-semibold text-sage text-decoration-none">
              Create Account
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .sa-spin { animation: saSpin 0.8s linear infinite; }
      `}</style>
    </div>
  );
}
