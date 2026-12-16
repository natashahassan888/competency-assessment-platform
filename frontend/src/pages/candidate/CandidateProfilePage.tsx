import React, { useState } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export function CandidateProfilePage() {
  const { user, refreshProfile } = useAuth();
  const profile = user?.candidateProfile;

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [skillsText, setSkillsText] = useState((profile?.skills || []).join(', '));
  const [experienceYears, setExperienceYears] = useState(profile?.experienceYears || 0);
  const [resumeText, setResumeText] = useState(profile?.resumeText || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await apiClient.patch('/auth/profile', {
        fullName,
        headline,
        bio,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experienceYears: Number(experienceYears),
        resumeText,
        portfolioUrl,
      });
      await refreshProfile();
      setSavedMsg('Profile updated! Your AI job matches will reflect these skills immediately.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto" style={{ maxWidth: 820 }}>
      <h3 className="fw-bold text-navy mb-1">Candidate Profile &amp; Skills</h3>
      <p className="text-muted small mb-4">
        Keep your skills and experience summary accurate for Scikit-learn job matching.
      </p>

      {savedMsg && <div className="alert alert-success py-2 small">{savedMsg}</div>}

      <div className="sa-card p-4">
        <form onSubmit={handleSave} className="row g-3">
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
            <label className="form-label small fw-semibold text-navy">Years of Experience</label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="form-control"
              value={experienceYears}
              onChange={(e) => setExperienceYears(Number(e.target.value))}
            />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold text-navy">Headline</label>
            <input
              type="text"
              className="form-control"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold text-navy">Skills (comma separated)</label>
            <input
              type="text"
              className="form-control"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold text-navy">Bio</label>
            <textarea
              className="form-control"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold text-navy">Resume / Technical Summary (used by NLP Matcher)</label>
            <textarea
              className="form-control"
              rows={4}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold text-navy">Portfolio / GitHub URL</label>
            <input
              type="url"
              className="form-control"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
            />
          </div>
          <div className="col-12">
            <button className="btn btn-purple px-4" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
