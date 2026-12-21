import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Competency, SkillCategory } from '../../types';
import { StatusBadge } from '../../components/ui';

export function AdminSkillsPage() {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [skillName, setSkillName] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');

  const [compName, setCompName] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [compSkillsText, setCompSkillsText] = useState('');
  const [compGuidelines, setCompGuidelines] = useState('');
  const [compCatId, setCompCatId] = useState('');

  const loadData = async () => {
    const [catsRes, compsRes] = await Promise.all([
      apiClient.get<SkillCategory[]>('/skills/categories'),
      apiClient.get<Competency[]>('/competencies'),
    ]);
    setCategories(catsRes.data);
    setCompetencies(compsRes.data);
    if (catsRes.data.length > 0 && !selectedCatId) {
      setSelectedCatId(catsRes.data[0].id);
      setCompCatId(catsRes.data[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCat = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/skills/categories', { name: catName, description: catDesc });
    setCatName('');
    setCatDesc('');
    await loadData();
  };

  const handleCreateSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/skills', { name: skillName, categoryId: selectedCatId });
    setSkillName('');
    await loadData();
  };

  const handleDeleteSkill = async (id: string) => {
    await apiClient.delete(`/skills/${id}`);
    await loadData();
  };

  const handleCreateCompetency = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/competencies', {
      name: compName,
      description: compDesc,
      categoryId: compCatId || undefined,
      requiredSkills: compSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      evidenceGuidelines: compGuidelines,
    });
    setCompName('');
    setCompDesc('');
    setCompSkillsText('');
    setCompGuidelines('');
    await loadData();
  };

  const handleDeleteCompetency = async (id: string) => {
    await apiClient.delete(`/competencies/${id}`);
    await loadData();
  };

  return (
    <div className="sa-reveal">
      <div className="mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Competencies &amp; Skills
        </h2>
      </div>

      {/* Create Competency */}
      <div className="sa-card p-4 mb-4">
        <h5 className="fw-semibold text-ink mb-3" style={{ fontSize: '1.05rem' }}>
          Add Competency
        </h5>
        <form onSubmit={handleCreateCompetency} className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Competency Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Cloud Deployment & Containerization"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              required
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={compCatId}
              onChange={(e) => setCompCatId(e.target.value)}
            >
              <option value="">General</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Required Skills</label>
            <input
              type="text"
              className="form-control"
              placeholder="Docker, Linux, CI/CD"
              value={compSkillsText}
              onChange={(e) => setCompSkillsText(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={2}
              value={compDesc}
              onChange={(e) => setCompDesc(e.target.value)}
              minLength={10}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Evidence Guidelines</label>
            <textarea
              className="form-control"
              rows={2}
              value={compGuidelines}
              onChange={(e) => setCompGuidelines(e.target.value)}
            />
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-terracotta btn-sm">
              Save Competency
            </button>
          </div>
        </form>
      </div>

      {/* Existing Competencies */}
      <div className="row g-3 mb-4">
        {competencies.map((comp) => (
          <div className="col-md-6" key={comp.id}>
            <div className="sa-card p-4 h-100">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <StatusBadge tone="sage" className="mb-1">
                    {comp.category?.name || 'General'}
                  </StatusBadge>
                  <h6 className="fw-semibold text-ink mb-0 mt-1">{comp.name}</h6>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger-soft"
                  onClick={() => handleDeleteCompetency(comp.id)}
                  aria-label={`Delete ${comp.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="small text-taupe mb-2">{comp.description}</p>
              <div className="d-flex flex-wrap gap-1">
                {(comp.requiredSkills || []).map((sk) => (
                  <span key={sk} className="sa-chip">{sk}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Categories & Skills Forms */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="sa-card p-4 h-100">
            <h6 className="fw-semibold text-ink mb-3">Add Skill Category</h6>
            <form onSubmit={handleCreateCat} className="d-flex flex-column gap-2">
              <input
                type="text"
                className="form-control"
                placeholder="Category name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
              <input
                type="text"
                className="form-control"
                placeholder="Description"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
              <button className="btn btn-sage btn-sm align-self-start mt-1" type="submit">
                Create Category
              </button>
            </form>
          </div>
        </div>

        <div className="col-md-6">
          <div className="sa-card p-4 h-100">
            <h6 className="fw-semibold text-ink mb-3">Add Skill</h6>
            <form onSubmit={handleCreateSkill} className="d-flex flex-column gap-2">
              <select
                className="form-select"
                value={selectedCatId}
                onChange={(e) => setSelectedCatId(e.target.value)}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="text"
                className="form-control"
                placeholder="Skill name"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                required
              />
              <button className="btn btn-terracotta btn-sm align-self-start mt-1" type="submit">
                Add Skill
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Category Cards */}
      <div className="row g-3">
        {categories.map((cat) => (
          <div className="col-md-6" key={cat.id}>
            <div className="sa-card p-4 h-100">
              <h6 className="fw-semibold text-ink mb-1">{cat.name}</h6>
              <p className="small text-taupe mb-3">{cat.description}</p>
              <div className="d-flex flex-wrap gap-2">
                {(cat.skills || []).map((skill) => (
                  <span key={skill.id} className="sa-chip">
                    <span>{skill.name}</span>
                    <button
                      type="button"
                      className="border-0 bg-transparent p-0 d-inline-flex text-taupe"
                      aria-label={`Remove ${skill.name}`}
                      onClick={() => handleDeleteSkill(skill.id)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
