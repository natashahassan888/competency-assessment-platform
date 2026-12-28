import { SkillPicker } from '../../components/SkillPicker';
import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

// Split the extracted PDF text into editable profile fields.
function readProfile(text: string, detected: string[]) {
  const sections: Record<string, string[]> = { header: [] };
  let section = 'header';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw
      .trim()
      .replace(/^[•▪-]\s*/, '')
      .replace(/\s+/g, ' ');
    const title = line.toLowerCase().replace(/:$/, '');
    if (
      /^(profile|about me|summary|professional summary|technical skills|skills|core skills|(?:work |professional )?experience|(?:selected |personal )?projects|education|certifications|languages|references|interests|awards)$/.test(
        title,
      )
    ) {
      section = title.split(' ').pop()!;
      sections[section] ??= [];
    } else if (line) sections[section].push(line);
  }
  const header = sections.header.filter(
    (s) => !/^(cv|resume|curriculum vitae)$/i.test(s),
  );
  const name = header[0] || '';
  const fullName =
    /^[\p{L}][\p{L}\p{M}.'’ -]{1,149}$/u.test(name) &&
    name.split(' ').length <= 6 &&
    !/developer|engineer|manager|designer|analyst/i.test(name)
      ? name
      : '';
  const title = header[fullName ? 1 : 0] || '';
  const headline =
    title.length <= 180 &&
    /developer|engineer|manager|designer|analyst|student|intern|specialist|consultant|scientist|architect|lead|assistant|accountant|writer|officer|administrator|researcher/i.test(
      title,
    ) &&
    !/@|https?:/.test(title)
      ? title
      : '';
  const bio = (sections.profile || sections.summary || sections.me || [])
    .join(' ')
    .slice(0, 2000);

  // Prefer explicit skill lists. Fall back to the Python keyword matches.
  const listed = (sections.skills || [])
    .flatMap((line) => line.replace(/^[^:]{1,30}:\s*/, '').split(/[,;|]/))
    .map((s) => s.trim())
    .filter(
      (s) =>
        !/^(frontend|backend|data and tools|tools|frameworks|databases|programming languages|front end|back end)$/i.test(
          s,
        ) && /^[\p{L}][\p{L}\p{M}\d .+#&()'’/_:-]{0,59}$/u.test(s),
    );
  const skills = Array.from(
    new Map(
      (listed.length ? listed : detected).map((s) => [s.toLowerCase(), s]),
    ).values(),
  );

  // Keep concrete achievements and omit contact details and section labels.
  const highlights = (lines: string[] = []) =>
    lines.filter(
      (s) => s.length > 32 && !/@|https?:/.test(s) && /[.!?]$/.test(s),
    );
  const work = highlights(sections.experience);
  const projects = highlights(sections.projects);
  const summary = [
    ...work.slice(0, 2),
    ...projects.slice(0, 1),
    ...(projects.length > 1 ? projects.slice(-1) : []),
  ]
    .join('\n')
    .slice(0, 900);
  const link = text.match(
    /(?:https?:\/\/)?github\.com\/[\w.-]+|(?:portfolio|website)\s*:?\s*(https?:\/\/[^\s]+)/i,
  );
  const url = link?.[1] || link?.[0] || '';
  return {
    fullName,
    headline,
    bio,
    skills,
    summary: summary || skills.join(', '),
    url: url && !/^https?:/i.test(url) ? 'https://' + url : url,
  };
}

export function CandidateProfilePage() {
  const { user, refreshProfile } = useAuth();
  const profile = user?.candidateProfile;

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillDraft, setSkillDraft] = useState('');
  const [experienceYears, setExperienceYears] = useState(
    profile?.experienceYears || 0,
  );
  const [resumeText, setResumeText] = useState(profile?.resumeText || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [reading, setReading] = useState(false);
  const [review, setReview] = useState('');
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reading) return;
    if (
      review &&
      fullName.trim() !== user?.fullName &&
      !window.confirm(
        `Change the profile name from ${user?.fullName} to ${fullName}? Your sign-in email stays the same.`,
      )
    )
      return;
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
      setReview('');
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
          <div className="col-12">
            {' '}
            <label className="form-label">
              Import CV
              <input
                className="form-control"
                type="file"
                disabled={saving || reading}
                accept=".pdf,.docx"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = '';
                  setSavedMsg('');
                  setErrorMsg('');
                  if (
                    !/\.(pdf|docx)$/i.test(file.name) ||
                    !file.size ||
                    file.size > 3000000
                  ) {
                    setErrorMsg('Choose a PDF or DOCX up to 3 MB.');
                    return;
                  }
                  setReading(true);
                  const body = new FormData();
                  body.append('file', file);
                  try {
                    const { data } = await apiClient.post(
                      '/study/resume',
                      body,
                    );
                    if (!data.text.trim()) {
                      setErrorMsg(
                        'No text found. For a scanned CV, use a searchable PDF or paste the text below.',
                      );
                      return;
                    }
                    // Only update the draft. Save Profile writes to the database.
                    const cv = readProfile(data.text, data.skills || []);
                    if (
                      !cv.fullName &&
                      !cv.headline &&
                      !cv.bio &&
                      !cv.summary &&
                      !cv.url
                    ) {
                      setErrorMsg(
                        'No profile fields recognised. Enter your details manually.',
                      );
                      return;
                    }
                    const changedName =
                      cv.fullName && cv.fullName !== user?.fullName;
                    if (cv.fullName) setFullName(cv.fullName);
                    if (cv.headline) setHeadline(cv.headline);
                    if (cv.bio) setBio(cv.bio);
                    if (cv.skills.length) {
                      setSkills(cv.skills);
                      setSkillDraft('');
                    }
                    if (cv.summary) setResumeText(cv.summary);
                    if (cv.url) setPortfolioUrl(cv.url);
                    setReview(
                      (changedName
                        ? `This CV says ${cv.fullName}. You are signed in as ${user?.fullName}. `
                        : '') +
                        'Unsaved preview. Skills found replace the list. Missing fields keep existing values. Check experience and portfolio before saving.',
                    );
                  } catch (error: any) {
                    const status = error.response?.status;
                    const reason = error.response?.data?.message;
                    if (!status)
                      setErrorMsg(
                        'Cannot reach the backend. Check the NestJS terminal.',
                      );
                    else if (status === 401)
                      setErrorMsg('Sign in again to import your CV.');
                    else if (status === 503)
                      setErrorMsg(
                        'Cannot reach Python. Check the AI service and AI_SERVICE_URL.',
                      );
                    else if (status === 413)
                      setErrorMsg('File exceeds the upload limit.');
                    else
                      setErrorMsg(
                        'Import failed (' +
                          status +
                          '). ' +
                          (reason || 'Check the server logs.'),
                      );
                  } finally {
                    setReading(false);
                  }
                }}
              />
            </label>
            <div role="status" className="small">
              {reading ? 'Reading CV…' : review}
            </div>
          </div>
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
            <label htmlFor="prof-resume" className="form-label">
              Technical Summary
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
            <button
              className="btn btn-terracotta px-4"
              type="submit"
              disabled={saving || reading}
            >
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
