import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { fieldError } from '../fields';

// Include the organisation catalogue and common professional skills.
const common =
  'Excel|Power BI|SQL|PostgreSQL|Tableau|Data analysis|Machine learning|Python|Java|C++|C#|React|TypeScript|JavaScript|Node.js|NestJS|HTML|CSS|Git|AWS|Docker|Figma|UX research|Visual design|Project management|Agile|Product management|Communication|Public speaking|Technical writing|Leadership|Teamwork|Recruitment|Sales|Marketing|Customer support|Accounting|Financial modelling|Risk management|Compliance|Research|Negotiation|Supply chain|Operations|Quality assurance|Business analysis|Report writing'.split(
    '|',
  );
interface Props {
  skills: string[];
  setSkills: (value: string[]) => void;
  draft: string;
  setDraft: (value: string) => void;
}
export function SkillPicker({ skills, setSkills, draft, setDraft }: Props) {
  const [catalog, setCatalog] = useState(common);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    apiClient
      .get('/skills')
      .then((r) => setCatalog([...new Set<string>([...r.data.map((s: any) => s.name), ...common])]))
      .catch(() => {});
  }, []);
  const search = draft.trim().toLowerCase();
  const matches = catalog
    .filter(
      (s) =>
        s.toLowerCase().includes(search) && !skills.some((k) => k.toLowerCase() === s.toLowerCase()),
    )
    .slice(0, 6);
  function add(value: string) {
    const next = [...skills, value.trim()];
    const problem = fieldError('skills', next);
    setError(problem);
    if (!problem) {
      setSkills(next);
      setDraft('');
      setOpen(false);
    }
  }
  return (
    <div
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="d-flex flex-wrap gap-2 mb-2">
        {skills.map((s) => (
          <button
            type="button"
            className="sa-chip border-0"
            key={s}
            aria-label={'Remove ' + s}
            onClick={() => {
              setSkills(skills.filter((x) => x !== s));
              setError('');
            }}
          >
            {s} ×
          </button>
        ))}
      </div>
      <input
        className="form-control"
        id="prof-skills"
        autoComplete="off"
        placeholder="Search or add a skill"
        value={draft}
        maxLength={60}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setDraft(e.target.value);
          setError('');
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (['Enter', ','].includes(e.key)) {
            e.preventDefault();
            if (search) add(draft);
          }
        }}
      />
      {open && (
        <div className="list-group mt-1" style={{ maxHeight: 158, overflowY: 'auto' }}>
          {search && !matches.some((x) => x.toLowerCase() === search) && (
            <button
              type="button"
              className="list-group-item list-group-item-action"
              onClick={() => add(draft)}
            >
              + Add “{draft}”
            </button>
          )}
          {matches.map((s) => (
            <button
              key={s}
              type="button"
              className="list-group-item list-group-item-action"
              onClick={() => add(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {error && (
        <small role="alert" className="text-danger">
          {error}
        </small>
      )}
    </div>
  );
}
