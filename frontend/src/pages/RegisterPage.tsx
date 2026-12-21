import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, X } from 'lucide-react';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'CANDIDATE' | 'RECRUITER'>('CANDIDATE');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [headline, setHeadline] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const commitSkill = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !skills.includes(s));
    if (parts.length > 0) {
      setSkills((prev) => [...prev, ...parts]);
    }
    setSkillDraft('');
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitSkill(skillDraft);
    }
  };

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const pendingSkills = skillDraft
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !skills.includes(s));
      const finalSkills = [...skills, ...pendingSkills];

      const user = await register({
        email,
        password,
        fullName,
        role,
        companyName: role === 'RECRUITER' ? companyName : undefined,
        headline: role === 'CANDIDATE' ? headline : undefined,
        skills: role === 'CANDIDATE' ? finalSkills : undefined,
      });
      navigate(getDashboardPath(user.role));
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 sa-warm-canvas d-flex flex-column justify-content-center align-items-center p-3 py-5">
      <div className="w-100 sa-reveal" style={{ maxWidth: 460 }}>
        <div className="text-center mb-4">
          <Link to="/" className="text-decoration-none d-inline-block">
            <BrandLogo size="lg" />
          </Link>
        </div>

        <div className="sa-auth-card p-4 p-md-5">
          <h1 className="fw-bold text-ink text-center mb-3" style={{ fontSize: '1.45rem' }}>
            Create Account
          </h1>

          <div className="sa-segmented mb-4" role="tablist" aria-label="Account type">
            <button
              type="button"
              role="tab"
              aria-selected={role === 'CANDIDATE'}
              className={`sa-segmented-btn ${role === 'CANDIDATE' ? 'active' : ''}`}
              onClick={() => setRole('CANDIDATE')}
            >
              Candidate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'RECRUITER'}
              className={`sa-segmented-btn ${role === 'RECRUITER' ? 'active' : ''}`}
              onClick={() => setRole('RECRUITER')}
            >
              Organization / Recruiter
            </button>
          </div>

          {error && (
            <div className="sa-alert sa-alert-error mb-3" role="alert">
              <AlertCircle size={16} className="flex-shrink-0 mt-1" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <div>
              <label htmlFor="reg-name" className="form-label">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="form-control"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="form-label">
                Email Address
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="form-label">
                Password
              </label>
              <div className="position-relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control pe-5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  autoComplete="new-password"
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

            {role === 'CANDIDATE' ? (
              <>
                <div>
                  <label htmlFor="reg-headline" className="form-label">
                    Headline
                  </label>
                  <input
                    id="reg-headline"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Full-Stack Developer"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="reg-skills" className="form-label">
                    Skills
                  </label>
                  <div
                    className="form-control d-flex flex-wrap gap-1 align-items-center"
                    style={{ minHeight: 42, padding: '0.35rem 0.5rem' }}
                  >
                    {skills.map((skill) => (
                      <span key={skill} className="sa-chip">
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="border-0 bg-transparent p-0 d-inline-flex text-taupe"
                          aria-label={`Remove ${skill}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <input
                      id="reg-skills"
                      type="text"
                      value={skillDraft}
                      onChange={(e) => setSkillDraft(e.target.value)}
                      onKeyDown={handleSkillKeyDown}
                      onBlur={() => skillDraft.trim() && commitSkill(skillDraft)}
                      placeholder={skills.length === 0 ? 'Add skills (press Enter or comma)' : 'Add more...'}
                      className="border-0 flex-grow-1 bg-transparent"
                      style={{ outline: 'none', minWidth: 120, fontSize: '0.88rem' }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="reg-company" className="form-label">
                  Organization Name
                </label>
                <input
                  id="reg-company"
                  type="text"
                  className="form-control"
                  placeholder="Your organization name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-terracotta w-100 py-2 mt-2"
              disabled={submitting}
            >
              {submitting && <Loader2 size={16} className="sa-spin" />}
              {submitting
                ? 'Creating Account...'
                : `Register as ${role === 'CANDIDATE' ? 'Candidate' : 'Organization'}`}
            </button>
          </form>

          <div className="text-center small text-taupe mt-4">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold text-sage text-decoration-none">
              Sign in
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
