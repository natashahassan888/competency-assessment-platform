import { SkillPicker } from '../../components/SkillPicker';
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
              maxLength={150}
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
              max="80"
              required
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
              maxLength={180}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-Stack Developer"
            />
          </div>
          <div className="col-12">
            <label htmlFor="prof-skills" className="form-label">
              Skills
            </label>
            <SkillPicker
              skills={skills}
              setSkills={setSkills}
              draft={skillDraft}
              setDraft={setSkillDraft}
            />
          </div>
          <div className="col-12">
            <label htmlFor="prof-bio" className="form-label">
              Bio
            </label>
            <textarea
              id="prof-bio"
              className="form-control"
              rows={2}
              maxLength={2000}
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
                  if (!/\.(pdf|docx)$/i.test(file.name) || !file.size || file.size > 3000000) {
                    setErrorMsg('Choose a PDF or DOCX up to 3 MB.');
                    return;
                  }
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
              maxLength={10000}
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
              maxLength={300}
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
