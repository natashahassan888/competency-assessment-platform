import { ReviewQueue } from './ReviewQueue';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Search, Trash2, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  Competency,
  SkillCategory,
  User,
} from '../../types';
import { EmptyState, StatusBadge } from '../../components/ui';

interface DraftQuestion {
  prompt: string;
  type: 'MCQ' | 'SHORT_ANSWER' | 'SQL' | 'SCENARIO';
  optionsText: string;
  correctAnswer: string;
  rubricKeywordsText: string;
  points: number;
}

type InspectorTab = 'assign' | 'questions' | 'results' | 'settings';

export function ManageAssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [candidates, setCandidates] = useState<User[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderStep, setBuilderStep] = useState<1 | 2>(1);
  const [searchTerm, setSearchTerm] = useState('');

  // Selected assessment inspection
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('assign');
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);
  const [results, setResults] = useState<AssessmentAttempt[]>([]);
  const [assignCandidateId, setAssignCandidateId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [panelMsg, setPanelMsg] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [editDuration, setEditDuration] = useState(25);
  const [editPassingScore, setEditPassingScore] = useState(70);
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQType, setNewQType] = useState<'MCQ' | 'SHORT_ANSWER' | 'SQL' | 'SCENARIO'>('MCQ');
  const [newQOptions, setNewQOptions] = useState('Option A, Option B, Option C');
  const [newQAnswer, setNewQAnswer] = useState('Option A');
  const [newQPoints, setNewQPoints] = useState(20);

  // Create form state
  const sqlPrompt =
    'Write one SELECT on reports(region TEXT, total INTEGER) that returns only the region with the highest total.';
  const [limit, setLimit] = useState(2);
  const [certify, setCertify] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState(
    'Answer every question independently within the allotted time.',
  );
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [passingScore, setPassingScore] = useState(70);
  const [difficulty, setDifficulty] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('INTERMEDIATE');
  const [categoryId, setCategoryId] = useState('');
  const [selectedCompetencyIds, setSelectedCompetencyIds] = useState<string[]>([]);
  const [tagsText, setTagsText] = useState('TypeScript, APIs');
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    {
      prompt: '',
      type: 'MCQ',
      optionsText: 'Option A, Option B, Option C, Option D',
      correctAnswer: 'Option A',
      rubricKeywordsText: '',
      points: 20,
    },
  ]);

  const loadData = async () => {
    const [aRes, cRes, compRes, candRes] = await Promise.all([
      apiClient.get<Assessment[]>('/assessments'),
      apiClient.get<SkillCategory[]>('/skills/categories'),
      apiClient.get<Competency[]>('/competencies'),
      apiClient.get<User[]>('/assessments/organization/candidates'),
    ]);
    setAssessments(aRes.data);
    setCategories(cRes.data);
    setCompetencies(compRes.data);
    setCandidates(candRes.data);
    if (candRes.data.length > 0 && !assignCandidateId) {
      setAssignCandidateId(candRes.data[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleCompetencySelection = (id: string) => {
    setSelectedCompetencyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const addDraftQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        prompt: '',
        type: 'SHORT_ANSWER',
        optionsText: '',
        correctAnswer: '',
        rubricKeywordsText: 'keyword1, keyword2',
        points: 30,
      },
    ]);
  };

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/assessments', {
      title,
      description,
      instructions,
      durationMinutes: Number(durationMinutes),
      attemptLimit: limit,
      certify,
      passingScore: Number(passingScore),
      difficulty,
      categoryId: categoryId || undefined,
      competencyIds: selectedCompetencyIds,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isPublished: true,
      questions: questions.map((q, idx) => ({
        prompt: q.prompt,
        type: q.type,
        options:
          q.type === 'MCQ'
            ? q.optionsText
                .split(',')
                .map((o) => o.trim())
                .filter(Boolean)
            : [],
        correctAnswer: q.correctAnswer,
        rubricKeywords: ['SHORT_ANSWER', 'SCENARIO'].includes(q.type)
          ? q.rubricKeywordsText
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean)
          : [],
        points: Number(q.points),
        orderIndex: idx,
      })),
    });
    setTitle('');
    setDescription('');
    setSelectedCompetencyIds([]);
    setBuilderStep(1);
    setShowBuilder(false);
    await loadData();
  };

  const togglePublish = async (assessment: Assessment) => {
    await apiClient.patch(`/assessments/${assessment.id}`, {
      isPublished: !assessment.isPublished,
    });
    await loadData();
  };

  const inspectAssessment = async (assessment: Assessment) => {
    setPanelMsg('');
    try {
      const [detailRes, assignRes, resRes] = await Promise.all([
        apiClient.get<Assessment>(`/assessments/${assessment.id}`),
        apiClient.get<AssessmentAssignment[]>(`/assessments/${assessment.id}/assignments`),
        apiClient.get<AssessmentAttempt[]>(`/assessments/${assessment.id}/results`),
      ]);
      setSelectedAssessment(detailRes.data);
      setEditTitle(detailRes.data.title);
      setEditInstructions(detailRes.data.instructions || '');
      setEditDuration(detailRes.data.durationMinutes);
      setEditPassingScore(detailRes.data.passingScore);
      setAssignments(assignRes.data);
      setResults(resRes.data);
    } catch (err: any) {
      setSelectedAssessment(assessment);
      setPanelMsg(
        err.response?.data?.message ||
          'Only the owning organization can monitor assignments and results.',
      );
      setAssignments([]);
      setResults([]);
    }
  };

  const handleUpdateAssessmentDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment) return;
    await apiClient.patch(`/assessments/${selectedAssessment.id}`, {
      title: editTitle,
      instructions: editInstructions,
      durationMinutes: Number(editDuration),
      passingScore: Number(editPassingScore),
    });
    setPanelMsg('Assessment updated.');
    await loadData();
    await inspectAssessment(selectedAssessment);
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment) return;
    await apiClient.post(`/assessments/${selectedAssessment.id}/questions`, {
      prompt: newQPrompt,
      type: newQType,
      options:
        newQType === 'MCQ'
          ? newQOptions
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : [],
      correctAnswer: newQAnswer,
      points: Number(newQPoints),
    });
    setNewQPrompt('');
    setPanelMsg('Question added.');
    await inspectAssessment(selectedAssessment);
  };

  const handleDeleteSingleQuestion = async (questionId: string) => {
    if (!selectedAssessment) return;
    await apiClient.delete(`/assessments/${selectedAssessment.id}/questions/${questionId}`);
    setPanelMsg('Question removed.');
    await inspectAssessment(selectedAssessment);
  };

  const handleAssignCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment || !assignCandidateId) return;
    setPanelMsg('');
    try {
      await apiClient.post(`/assessments/${selectedAssessment.id}/assign`, {
        candidateId: assignCandidateId,
        dueDate: assignDueDate || undefined,
        notes: assignNotes || undefined,
      });
      setAssignNotes('');
      setPanelMsg('Assessment assigned.');
      await inspectAssessment(selectedAssessment);
    } catch (err: any) {
      setPanelMsg(err.response?.data?.message || 'Could not assign assessment.');
    }
  };

  const filteredAssessments = assessments.filter((a) =>
    a.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="sa-reveal">
      <ReviewQueue />
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h2 className="fw-bold text-ink mb-0" style={{ fontSize: '1.55rem' }}>
          Assessments &amp; Assignments
        </h2>
        <button
          type="button"
          className={`btn btn-sm ${showBuilder ? 'btn-outline-stone' : 'btn-sage'}`}
          onClick={() => {
            setShowBuilder((s) => !s);
            setBuilderStep(1);
          }}
        >
          {showBuilder ? <X size={15} /> : <Plus size={15} />}
          {showBuilder ? 'Close Builder' : 'New Assessment'}
        </button>
      </div>

      {/* Grouped 2-Step Assessment Builder */}
      {showBuilder && (
        <div className="sa-card p-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="fw-semibold text-ink mb-0" style={{ fontSize: '1.08rem' }}>
              Create Assessment
            </h5>
            <div className="d-flex gap-2">
              <button
                type="button"
                className={`btn btn-sm ${builderStep === 1 ? 'btn-sage' : 'btn-outline-stone'}`}
                onClick={() => setBuilderStep(1)}
              >
                1. Details &amp; Competencies
              </button>
              <button
                type="button"
                className={`btn btn-sm ${builderStep === 2 ? 'btn-sage' : 'btn-outline-stone'}`}
                onClick={() => setBuilderStep(2)}
              >
                2. Questions ({questions.length})
              </button>
            </div>
          </div>

          <form onSubmit={handleCreate}>
            {builderStep === 1 ? (
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    <option value="">General</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Difficulty</label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    minLength={10}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Candidate Instructions</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">
                    Attempts
                    <input
                      className="form-control"
                      type="number"
                      min={1}
                      max={10}
                      value={limit}
                      onChange={(e) => setLimit(+e.target.value)}
                    />
                  </label>
                  <label className="d-block">
                    <input
                      type="checkbox"
                      checked={certify}
                      onChange={(e) => setCertify(e.target.checked)}
                    />{' '}
                    Issue certificates
                  </label>
                  <label className="form-label">Duration (mins)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Passing Score (%)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={passingScore}
                    onChange={(e) => setPassingScore(Number(e.target.value))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Skill Tags</label>
                  <input
                    type="text"
                    className="form-control"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Competencies</label>
                  <div className="d-flex flex-wrap gap-2">
                    {competencies.map((comp) => {
                      const checked = selectedCompetencyIds.includes(comp.id);
                      return (
                        <button
                          type="button"
                          key={comp.id}
                          className={`btn btn-sm ${checked ? 'btn-sage' : 'btn-outline-stone'}`}
                          onClick={() => toggleCompetencySelection(comp.id)}
                        >
                          {comp.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-12 d-flex justify-content-end pt-2">
                  <button
                    type="button"
                    className="btn btn-terracotta btn-sm"
                    onClick={() => setBuilderStep(2)}
                  >
                    Next: Add Questions
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="d-flex justify-content-end mb-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-stone"
                    onClick={addDraftQuestion}
                  >
                    <Plus size={14} />
                    Add Question
                  </button>
                </div>

                <div className="d-flex flex-column gap-3 mb-4">
                  {questions.map((q, idx) => (
                    <div key={idx} className="sa-subpanel p-3">
                      <div className="row g-2">
                        <div className="col-md-7">
                          <label className="form-label">Question {idx + 1}</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            readOnly={q.type === 'SQL'}
                            value={q.prompt}
                            onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                            required
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label">Type</label>
                          <select
                            className="form-select form-select-sm"
                            value={q.type}
                            onChange={(e) =>
                              updateQuestion(idx, {
                                type: e.target.value as any,
                                ...(e.target.value === 'SQL'
                                  ? { prompt: sqlPrompt, correctAnswer: 'Fixture' }
                                  : {}),
                              })
                            }
                          >
                            <option value="MCQ">Multiple Choice</option>
                            <option value="SHORT_ANSWER">Short Answer</option>
                            <option value="SCENARIO">Scenario</option>
                            <option value="SQL">SQL · Highest total</option>
                          </select>
                        </div>
                        <div className="col-md-2">
                          <label className="form-label">Marks</label>
                          <input
                            type="number"
                            className="form-control form-control-sm"
                            value={q.points}
                            onChange={(e) => updateQuestion(idx, { points: Number(e.target.value) })}
                          />
                        </div>
                        {q.type === 'MCQ' && (
                          <div className="col-md-6">
                            <label className="form-label">Options (comma separated)</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={q.optionsText}
                              onChange={(e) => updateQuestion(idx, { optionsText: e.target.value })}
                            />
                          </div>
                        )}
                        <div className="col-md-6">
                          <label className="form-label">
                            {q.type === 'MCQ' ? 'Correct Option' : 'Reference Answer'}
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            value={q.correctAnswer}
                            onChange={(e) => updateQuestion(idx, { correctAnswer: e.target.value })}
                            required
                          />
                        </div>
                        {['SHORT_ANSWER', 'SCENARIO'].includes(q.type) && (
                          <div className="col-md-6">
                            <label className="form-label">Rubric Keywords</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={q.rubricKeywordsText}
                              onChange={(e) =>
                                updateQuestion(idx, { rubricKeywordsText: e.target.value })
                              }
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="d-flex justify-content-between pt-2">
                  <button
                    type="button"
                    className="btn btn-outline-stone btn-sm"
                    onClick={() => setBuilderStep(1)}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn btn-terracotta btn-sm">
                    Save &amp; Publish Assessment
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      <div className="row g-3">
        {/* Left: Assessments List */}
        <div className="col-lg-5 d-flex flex-column gap-3">
          <div className="position-relative">
            <Search
              size={15}
              className="position-absolute top-50 start-0 translate-middle-y ms-3 text-taupe"
            />
            <input
              type="text"
              className="form-control ps-5"
              placeholder="Search assessments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {filteredAssessments.map((a) => (
            <div
              key={a.id}
              className={`sa-card p-3 ${selectedAssessment?.id === a.id ? 'sa-card-selected' : ''}`}
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <StatusBadge tone="neutral">{a.difficulty}</StatusBadge>
                <StatusBadge tone={a.isPublished ? 'success' : 'neutral'}>
                  {a.isPublished ? 'Published' : 'Draft'}
                </StatusBadge>
              </div>
              <h6 className="fw-semibold text-ink mb-1">{a.title}</h6>
              <p className="small text-taupe mb-2">{a.description}</p>
              {a.competencies && a.competencies.length > 0 && (
                <div className="d-flex flex-wrap gap-1 mb-3">
                  {a.competencies.map((c) => (
                    <span key={c.id} className="sa-chip">
                      {c.name}
                    </span>
                  ))}
                </div>
              )}
              <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-terracotta"
                  onClick={() => inspectAssessment(a)}
                >
                  Manage &amp; Assign
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-stone"
                  onClick={() => togglePublish(a)}
                >
                  {a.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Inspector */}
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            {!selectedAssessment ? (
              <EmptyState
                title="Select an assessment"
                description="Choose an assessment to assign candidates, edit settings, manage questions, and review results."
              />
            ) : (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h5 className="fw-semibold text-ink mb-0">{selectedAssessment.title}</h5>
                  <StatusBadge tone={selectedAssessment.isPublished ? 'success' : 'neutral'}>
                    {selectedAssessment.isPublished ? 'Published' : 'Draft'}
                  </StatusBadge>
                </div>

                {panelMsg && (
                  <div className="sa-alert sa-alert-info mb-3">
                    <CheckCircle2 size={15} className="flex-shrink-0 mt-1" />
                    <span>{panelMsg}</span>
                  </div>
                )}

                {/* Inspector Tabs */}
                <div className="d-flex flex-wrap gap-2 mb-4 pb-2 border-bottom">
                  {(
                    [
                      ['assign', `Assignments (${assignments.length})`],
                      ['results', `Results (${results.length})`],
                      ['questions', `Questions (${selectedAssessment.questions?.length || 0})`],
                      ['settings', 'Settings'],
                    ] as Array<[InspectorTab, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`btn btn-sm ${inspectorTab === key ? 'btn-sage' : 'btn-outline-stone'}`}
                      onClick={() => setInspectorTab(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {inspectorTab === 'assign' && (
                  <>
                    <form onSubmit={handleAssignCandidate} className="sa-subpanel p-3 mb-4">
                      <div className="small fw-semibold text-ink mb-2">Assign Candidate</div>
                      <div className="row g-2">
                        <div className="col-md-5">
                          <select
                            className="form-select form-select-sm"
                            value={assignCandidateId}
                            onChange={(e) => setAssignCandidateId(e.target.value)}
                            required
                          >
                            {candidates.map((cand) => (
                              <option key={cand.id} value={cand.id}>
                                {cand.fullName} ({cand.email})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-md-3">
                          <input
                            type="date"
                            className="form-control form-control-sm"
                            value={assignDueDate}
                            onChange={(e) => setAssignDueDate(e.target.value)}
                          />
                        </div>
                        <div className="col-md-4 d-flex gap-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Note"
                            value={assignNotes}
                            onChange={(e) => setAssignNotes(e.target.value)}
                          />
                          <button type="submit" className="btn btn-sm btn-terracotta flex-shrink-0">
                            Assign
                          </button>
                        </div>
                      </div>
                    </form>

                    {assignments.length === 0 ? (
                      <EmptyState title="No candidates assigned yet" />
                    ) : (
                      <div className="table-responsive">
                        <table className="sa-table">
                          <thead>
                            <tr>
                              <th>Candidate</th>
                              <th>Status</th>
                              <th>Due Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {assignments.map((a) => (
                              <tr key={a.id}>
                                <td className="fw-medium text-ink">{a.candidate?.fullName}</td>
                                <td>
                                  <StatusBadge
                                    tone={
                                      a.status === 'COMPLETED'
                                        ? 'success'
                                        : a.status === 'IN_PROGRESS'
                                          ? 'warning'
                                          : 'terracotta'
                                    }
                                  >
                                    {a.status}
                                  </StatusBadge>
                                </td>
                                <td className="text-taupe">
                                  {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {inspectorTab === 'results' &&
                  (results.length === 0 ? (
                    <EmptyState title="No submitted results yet" />
                  ) : (
                    <div className="table-responsive">
                      <table className="sa-table">
                        <thead>
                          <tr>
                            <th>Candidate</th>
                            <th>Marks</th>
                            <th>Score</th>
                            <th>Status</th>
                            <th>Submitted</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.map((r) => (
                            <tr key={r.id}>
                              <td className="fw-medium text-ink">{r.candidate?.fullName}</td>
                              <td>
                                {r.score} / {r.maxScore}
                              </td>
                              <td className="fw-semibold text-ink">{r.percentage}%</td>
                              <td>
                                <StatusBadge tone={r.passed ? 'success' : 'error'}>
                                  {r.passed ? 'Passed' : 'Not Passed'}
                                </StatusBadge>
                              </td>
                              <td className="text-taupe">
                                {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}

                {inspectorTab === 'questions' && (
                  <>
                    <div className="d-flex flex-column gap-2 mb-3">
                      {(selectedAssessment.questions || []).map((q, idx) => (
                        <div
                          key={q.id}
                          className="p-2 px-3 rounded border d-flex justify-content-between align-items-center gap-2 small"
                          style={{ borderColor: '#E4DCD0' }}
                        >
                          <div>
                            <strong className="text-ink">Q{idx + 1}.</strong> {q.prompt}{' '}
                            <StatusBadge tone="neutral" className="ms-1">
                              {q.type}
                            </StatusBadge>
                            <StatusBadge tone="terracotta" className="ms-1">
                              {q.points} pts
                            </StatusBadge>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger-soft"
                            onClick={() => handleDeleteSingleQuestion(q.id)}
                            aria-label="Remove question"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddSingleQuestion} className="sa-subpanel p-3 row g-2 mx-0">
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="New question prompt"
                          readOnly={newQType === 'SQL'}
                          value={newQPrompt}
                          onChange={(e) => setNewQPrompt(e.target.value)}
                          minLength={5}
                          required
                        />
                      </div>
                      <div className="col-md-3">
                        <select
                          className="form-select form-select-sm"
                          value={newQType}
                          onChange={(e) => {
                            setNewQType(e.target.value as any);
                            if (e.target.value === 'SQL') {
                              setNewQPrompt(sqlPrompt);
                              setNewQAnswer('Fixture');
                            }
                          }}
                        >
                          <option value="MCQ">MCQ</option>
                          <option value="SHORT_ANSWER">Short Answer</option>
                          <option value="SCENARIO">Scenario</option>
                          <option value="SQL">SQL · Highest total</option>
                        </select>
                      </div>
                      <div className="col-md-3">
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={newQPoints}
                          onChange={(e) => setNewQPoints(Number(e.target.value))}
                          placeholder="Marks"
                        />
                      </div>
                      {newQType === 'MCQ' && (
                        <div className="col-md-6">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Options (comma separated)"
                            value={newQOptions}
                            onChange={(e) => setNewQOptions(e.target.value)}
                          />
                        </div>
                      )}
                      <div className={newQType === 'MCQ' ? 'col-md-4' : 'col-md-9'}>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Correct / Reference answer"
                          value={newQAnswer}
                          onChange={(e) => setNewQAnswer(e.target.value)}
                          required
                        />
                      </div>
                      <div className={newQType === 'MCQ' ? 'col-md-2' : 'col-md-3'}>
                        <button type="submit" className="btn btn-sm btn-sage w-100">
                          Add
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {inspectorTab === 'settings' && (
                  <form onSubmit={handleUpdateAssessmentDetails} className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">Duration (min)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={editDuration}
                        onChange={(e) => setEditDuration(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">Pass Score (%)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={editPassingScore}
                        onChange={(e) => setEditPassingScore(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Instructions</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={editInstructions}
                        onChange={(e) => setEditInstructions(e.target.value)}
                      />
                    </div>
                    <div className="col-12">
                      <button type="submit" className="btn btn-terracotta btn-sm">
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
