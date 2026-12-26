import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Identity } from '../components/Identity';
import { SkillPicker } from '../components/SkillPicker';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { fieldError } from '../fields';
import { ArrowRight, Check } from 'lucide-react';

// Keep the first two steps in memory. Create the account only once.
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, go] = useState(0);
  const [recruiter, choose] = useState(false);
  const [fields, update] = useState({
    fullName: '',
    email: '',
    password: '',
    confirm: '',
    headline: '',
    companyName: '',
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [error, showError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, reveal] = useState(false);
  const steps = ['Account', recruiter ? 'Organisation' : 'Profile', 'Review'];
  const selected = draft.trim() ? [...skills, draft.trim()] : skills;
  const { fullName, email, password, confirm, headline, companyName } = fields;
  function problem(key: keyof typeof fields) {
    if (key === 'confirm') return confirm !== password ? 'Passwords must match.' : '';
    return fieldError(key, fields[key], true);
  }
  function input(key: keyof typeof fields, label: string, limit: number) {
    const secret = key === 'password' || key === 'confirm';
    return (
      <label className="form-label w-100 mb-3">
        {label}
        <input
          className="form-control mt-1"
          value={fields[key]}
          maxLength={limit}
          autoComplete={
            secret ? 'new-password' : key === 'email' ? 'email' : key === 'fullName' ? 'name' : 'off'
          }
          type={secret && !visible ? 'password' : key === 'email' ? 'email' : 'text'}
          onChange={(e) => {
            update({ ...fields, [key]: e.target.value });
            showError('');
          }}
        />
        {fields[key] && problem(key) && <small className="text-danger">{problem(key)}</small>}
      </label>
    );
  }
  function advance() {
    let message =
      step === 0
        ? problem('fullName') || problem('email') || problem('password') || problem('confirm')
        : recruiter
          ? problem('companyName')
          : problem('headline') || fieldError('skills', selected);
    showError(message);
    if (message) return;
    if (step === 1 && !recruiter) {
      setSkills(selected);
      setDraft('');
    }
    go(step + 1);
  }
  async function finish() {
    if (busy) return;
    setBusy(true);
    try {
      const user = await register({
        fullName,
        email,
        password,
        role: recruiter ? 'RECRUITER' : 'CANDIDATE',
        ...(recruiter ? { companyName } : { headline: headline.trim(), skills }),
      });
      navigate(getDashboardPath(user.role));
    } catch (e: any) {
      if (e.message === 'Account awaiting administrator approval.') go(3);
      else
        showError(
          [e.response?.data?.message || 'Could not register. Check your connection.'].flat().join(' '),
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="entry">
      <Identity />
      <main className="entry-body sa-reveal">
        <div className="sa-auth-card p-4 p-md-5 w-100">
          {step === 3 ? (
            <>
              <Check />
              <h2>Account awaiting approval</h2>
              <Link to="/login">Return to sign in</Link>
            </>
          ) : (
            <>
              <div className="d-flex gap-2 mb-4">
                {steps.map((s, i) => (
                  <div
                    key={s}
                    aria-current={i === step ? 'step' : undefined}
                    className="flex-fill small pt-2"
                    style={{ borderTop: '4px solid ' + (step >= i ? '#385a53' : '#ded6c9') }}
                  >
                    {i + 1}. {s}
                  </div>
                ))}
              </div>
              <h1 className="h3 mb-4">
                {
                  ['Create account', recruiter ? 'Your organisation' : 'Your profile', 'Review details'][
                    step
                  ]
                }
              </h1>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step === 2) void finish();
                  else advance();
                }}
              >
                {step === 0 && (
                  <>
                    <div className="d-flex gap-2 mb-3">
                      {['Candidate', 'Recruiter'].map((s, i) => (
                        <button
                          type="button"
                          className={
                            'btn flex-fill ' + (recruiter === !!i ? 'btn-sage' : 'btn-outline-stone')
                          }
                          key={s}
                          aria-pressed={recruiter === !!i}
                          onClick={() => choose(!!i)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {input('fullName', 'Full name', 150)}
                    {input('email', 'Email', 180)}
                    {input('password', 'Password', 72)}
                    {input('confirm', 'Confirm password', 72)}
                    <label className="small">
                      <input type="checkbox" checked={visible} onChange={() => reveal(!visible)} /> Show
                      passwords
                    </label>
                  </>
                )}
                {step === 1 &&
                  (recruiter ? (
                    input('companyName', 'Organisation name', 180)
                  ) : (
                    <>
                      {input('headline', 'Professional headline (optional)', 180)}
                      <label htmlFor="prof-skills" className="form-label">
                        Skills (optional)
                      </label>
                      <SkillPicker {...{ skills, setSkills, draft, setDraft }} />
                      <button
                        type="button"
                        className="btn btn-link text-taupe px-0 mt-3"
                        onClick={() => {
                          setSkills([]);
                          setDraft('');
                          update({ ...fields, headline: '' });
                          showError('');
                          go(2);
                        }}
                      >
                        Complete later in Profile
                      </button>
                    </>
                  ))}
                {step === 2 && (
                  <div style={{ overflowWrap: 'anywhere' }}>
                    <b>{fullName}</b>
                    <p>{email}</p>
                    <hr />
                    {recruiter ? (
                      'Recruiter · ' + companyName
                    ) : (
                      <>
                        <p>{headline || 'Candidate'}</p>
                        {skills.map((s) => (
                          <span key={s} className="sa-chip me-1 mb-1">
                            {s}
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                )}
                {error && (
                  <div role="alert" className="sa-alert sa-alert-error mt-2">
                    {error}
                  </div>
                )}
                <div className="d-flex gap-2 mt-4">
                  {step > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline-stone"
                      disabled={busy}
                      onClick={() => {
                        showError('');
                        go(step - 1);
                      }}
                    >
                      Back
                    </button>
                  )}
                  <button type="submit" disabled={busy} className="btn btn-terracotta flex-fill">
                    {busy ? 'Saving…' : step === 2 ? 'Create account' : 'Continue'}{' '}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </>
          )}
          {step === 0 && (
            <div className="text-center small mt-3">
              Already registered? <Link to="/login">Sign in</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
