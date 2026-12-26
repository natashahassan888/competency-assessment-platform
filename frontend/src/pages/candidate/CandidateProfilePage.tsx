import React, { useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export function CandidateProfilePage() {
  const { user, refreshProfile } = useAuth();
  const profile = user?.candidateProfile;

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillDraft, setSkillDraft] = useState('');
  const [experienceYears, setExperienceYears] = useState(profile?.experienceYears || 0);
  const [resumeText, setResumeText] = useState(profile?.resumeText || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      const pendingSkills = skillDraft
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !skills.includes(s));
      const finalSkills = [...skills, ...pendingSkills];

      await apiClient.patch('/auth/profile', {
        fullName,
        headline,
        bio,
        skills: finalSkills,
        experienceYears: Number(experienceYears),
        resumeText,
        portfolioUrl,
      });
      setSkills(finalSkills);
      setSkillDraft('');
      await refreshProfile();
      setSavedMsg('Profile saved.');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto sa-reveal" style={{ maxWidth: 780 }}>
      <h2 className="fw-bold text-ink mb-4" style={{ fontSize: '1.55rem' }}>
        Profile &amp; Skills
      </h2>

      {savedMsg && (
        <div className="sa-alert sa-alert-success mb-3">
          <CheckCircle2 size={16} className="flex-shrink-0 mt-1" />
          <span>{savedMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="sa-alert sa-alert-error mb-3">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="sa-card p-4 p-md-5">
        <form onSubmit={handleSave} className="row g-3">
          <div className="col-md-6">
            <label htmlFor="prof-name" className="form-label">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              className="form-control"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="prof-exp" className="form-label">
              Years of Experience
            </label>
            <input
              id="prof-exp"
              type="number"
              step="0.5"
              min="0"
              className="form-control"
              value={experienceYears}
              onChange={(e) => setExperienceYears(Number(e.target.value))}
            />
          </div>
          <div className="col-12">
            <label htmlFor="prof-headline" className="form-label">
              Headline
            </label>
            <input
              id="prof-headline"
              type="text"
              className="form-control"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-Stack Developer"
            />
          </div>
          <div className="col-12">
            <label htmlFor="prof-skills" className="form-label">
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
                    onClick={() => setSkills((prev) => prev.filter((s) => s !== skill))}
                    className="border-0 bg-transparent p-0 d-inline-flex text-taupe"
                    aria-label={`Remove ${skill}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                id="prof-skills"
                type="text"
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    commitSkill(skillDraft);
                  }
                }}
                onBlur={() => skillDraft.trim() && commitSkill(skillDraft)}
                placeholder="Type a skill and press Enter"
                className="border-0 flex-grow-1 bg-transparent"
                style={{ outline: 'none', minWidth: 160, fontSize: '0.88rem' }}
              />
            </div>
          </div>
          <div className="col-12">
            <label htmlFor="prof-bio" className="form-label">
              Bio
            </label>
            <textarea
              id="prof-bio"
              className="form-control"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label">
              Import CV
              <input
                className="form-control"
                type="file"
                accept=".pdf,.docx"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const body = new FormData();
                  body.append('file', file);
                  try {
                    const { data } = await apiClient.post('/study/resume', body);
                    if (!data.text.trim()) {
                      alert('No readable text');
                      return;
                    }
                    setResumeText(data.text);
                    setSkills([...new Set<string>([...skills, ...data.skills])]);
                  } catch {
                    alert('Choose a readable PDF or DOCX under 3 MB and start Python');
                  }
                }}
              />
            </label>
            <br />
            <label htmlFor="prof-resume" className="form-label">
              Resume / Technical Summary
            </label>
            <textarea
              id="prof-resume"
              className="form-control"
              rows={4}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label htmlFor="prof-url" className="form-label">
              Portfolio / GitHub URL
            </label>
            <input
              id="prof-url"
              type="url"
              className="form-control"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://"
            />
          </div>
          <div className="col-12 pt-2">
            <button className="btn btn-terracotta px-4" type="submit" disabled={saving}>
              {saving && <Loader2 size={15} className="sa-spin" />}
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .sa-spin { animation: saSpin 0.8s linear infinite; }
      `}</style>
    </div>
  );
}
