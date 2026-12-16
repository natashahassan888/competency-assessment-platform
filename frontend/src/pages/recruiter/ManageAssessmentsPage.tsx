import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentAttempt,
  Competency,
  SkillCategory,
  User,
} from '../../types';

interface DraftQuestion {
  prompt: string;
  type: 'MCQ' | 'SHORT_ANSWER';
  optionsText: string;
  correctAnswer: string;
  rubricKeywordsText: string;
  points: number;
}

export function ManageAssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [candidates, setCandidates] = useState<User[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

  // Selected assessment inspection (edit + questions + assign + results)
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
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
  const [newQType, setNewQType] = useState<'MCQ' | 'SHORT_ANSWER'>('MCQ');
  const [newQOptions, setNewQOptions] = useState('Option A, Option B, Option C');
  const [newQAnswer, setNewQAnswer] = useState('Option A');
  const [newQPoints, setNewQPoints] = useState(20);

  // Create form state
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
        rubricKeywords:
          q.type === 'SHORT_ANSWER'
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
      setPanelMsg(err.response?.data?.message || 'Only the owning organization can monitor assignments/results.');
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
    setPanelMsg('Assessment details updated.');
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
    setPanelMsg('Question added to assessment.');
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
      setPanelMsg('Assessment assigned to candidate.');
      await inspectAssessment(selectedAssessment);
    } catch (err: any) {
      setPanelMsg(err.response?.data?.message || 'Could not assign assessment.');
    }
  };

  return (
    <div className="sa-reveal">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold text-navy mb-1">Assessments &amp; Candidate Assignments</h3>
          <p className="text-muted small mb-0">
            Create assessments linked to competencies, publish them, assign them to candidates, and monitor results.
          </p>
        </div>
        <button className="btn btn-purple" onClick={() => setShowBuilder((s) => !s)}>
          {showBuilder ? 'Close Builder' : '+ New Assessment'}
        </button>
      </div>

      {showBuilder && (
        <div className="sa-card p-4 mb-4">
          <h5 className="fw-bold text-navy mb-3">Create Competency Assessment</h5>
          <form onSubmit={handleCreate}>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Category</label>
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
                <label className="form-label small fw-semibold">Difficulty</label>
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
                <label className="form-label small fw-semibold">Description</label>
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
                <label className="form-label small fw-semibold">Candidate Instructions</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Associated Competencies</label>
                <div className="d-flex flex-wrap gap-2">
                  {competencies.map((comp) => {
                    const checked = selectedCompetencyIds.includes(comp.id);
                    return (
                      <button
                        type="button"
                        key={comp.id}
                        className={`btn btn-sm ${checked ? 'btn-purple' : 'btn-outline-secondary'}`}
                        onClick={() => toggleCompetencySelection(comp.id)}
                      >
                        {comp.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Duration (mins)</label>
                <input
                  type="number"
                  className="form-control"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Passing Score (%)</label>
                <input
                  type="number"
                  className="form-control"
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Skill Tags (comma separated)</label>
                <input
                  type="text"
                  className="form-control"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold text-navy mb-0">Questions ({questions.length})</h6>
              <button type="button" className="btn btn-sm btn-outline-purple" onClick={addDraftQuestion}>
                + Add Question
              </button>
            </div>

            <div className="d-flex flex-column gap-3 mb-4">
              {questions.map((q, idx) => (
                <div key={idx} className="p-3 rounded border bg-light">
                  <div className="row g-2">
                    <div className="col-md-7">
                      <label className="form-label small fw-semibold">Question {idx + 1} Prompt</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={q.prompt}
                        onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Format</label>
                      <select
                        className="form-select form-select-sm"
                        value={q.type}
                        onChange={(e) => updateQuestion(idx, { type: e.target.value as any })}
                      >
                        <option value="MCQ">Multiple Choice</option>
                        <option value="SHORT_ANSWER">Short Answer</option>
                      </select>
                    </div>
                    <div className="col-md-2">
                      <label className="form-label small fw-semibold">Marks</label>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        value={q.points}
                        onChange={(e) => updateQuestion(idx, { points: Number(e.target.value) })}
                      />
                    </div>

                    {q.type === 'MCQ' && (
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold">Options (comma separated)</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={q.optionsText}
                          onChange={(e) => updateQuestion(idx, { optionsText: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">
                        {q.type === 'MCQ' ? 'Exact Correct Option' : 'Reference Answer'}
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={q.correctAnswer}
                        onChange={(e) => updateQuestion(idx, { correctAnswer: e.target.value })}
                        required
                      />
                    </div>

                    {q.type === 'SHORT_ANSWER' && (
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold">
                          Rubric Keywords (comma separated)
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={q.rubricKeywordsText}
                          onChange={(e) => updateQuestion(idx, { rubricKeywordsText: e.target.value })}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button type="submit" className="btn btn-purple px-4">
              Save &amp; Publish Assessment
            </button>
          </form>
        </div>
      )}

      <div className="row g-4">
        {/* Left: Assessments List */}
        <div className="col-lg-5 d-flex flex-column gap-3">
          {assessments.map((a) => (
            <div
              key={a.id}
              className={`sa-card p-3 ${selectedAssessment?.id === a.id ? 'border-primary border-2' : ''}`}
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                <span className="badge badge-purple">{a.difficulty}</span>
                <span className={`badge ${a.isPublished ? 'bg-success' : 'bg-secondary'}`}>
                  {a.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
              <h6 className="fw-bold text-navy mt-1">{a.title}</h6>
              <p className="small text-muted mb-2">{a.description}</p>
              {a.competencies && a.competencies.length > 0 && (
                <div className="d-flex flex-wrap gap-1 mb-2">
                  {a.competencies.map((c) => (
                    <span key={c.id} className="badge badge-navy">
                      {c.name}
                    </span>
                  ))}
                </div>
              )}
              <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                <button className="btn btn-sm btn-purple" onClick={() => inspectAssessment(a)}>
                  Assign &amp; View Results
                </button>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => togglePublish(a)}>
                  {a.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Assignment & Results Monitoring Panel */}
        <div className="col-lg-7">
          <div className="sa-card p-4 h-100">
            {!selectedAssessment ? (
              <div className="text-center text-muted py-5">
                Select an assessment to assign candidates, monitor assignment status, and inspect results.
              </div>
            ) : (
              <>
                <h5 className="fw-bold text-navy mb-3">{selectedAssessment.title}</h5>
                {panelMsg && <div className="alert alert-info py-2 small">{panelMsg}</div>}

                {/* Edit Assessment Settings */}
                <form onSubmit={handleUpdateAssessmentDetails} className="p-3 rounded border bg-light mb-4">
                  <div className="small fw-bold text-navy mb-2">Edit Assessment Settings</div>
                  <div className="row g-2">
                    <div className="col-md-6">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        value={editDuration}
                        onChange={(e) => setEditDuration(Number(e.target.value))}
                        title="Duration (minutes)"
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        value={editPassingScore}
                        onChange={(e) => setEditPassingScore(Number(e.target.value))}
                        title="Passing score (%)"
                      />
                    </div>
                    <div className="col-md-9">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Instructions"
                        value={editInstructions}
                        onChange={(e) => setEditInstructions(e.target.value)}
                      />
                    </div>
                    <div className="col-md-3">
                      <button type="submit" className="btn btn-sm btn-navy w-100">
                        Update
                      </button>
                    </div>
                  </div>
                </form>

                {/* Questions Management */}
                <div className="mb-4">
                  <h6 className="fw-bold text-navy mb-2">
                    Questions ({selectedAssessment.questions?.length || 0})
                  </h6>
                  <div className="d-flex flex-column gap-2 mb-2">
                    {(selectedAssessment.questions || []).map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-2 rounded border d-flex justify-content-between align-items-center gap-2 small"
                      >
                        <div>
                          <strong className="text-navy">Q{idx + 1}.</strong> {q.prompt}{' '}
                          <span className="badge badge-navy ms-1">{q.type}</span>
                          <span className="badge badge-purple ms-1">{q.points}m</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger py-0"
                          onClick={() => handleDeleteSingleQuestion(q.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddSingleQuestion} className="row g-2 p-2 rounded border bg-light">
                    <div className="col-md-6">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="New question prompt..."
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
                        onChange={(e) => setNewQType(e.target.value as any)}
                      >
                        <option value="MCQ">MCQ</option>
                        <option value="SHORT_ANSWER">Short Answer</option>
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
                      <button type="submit" className="btn btn-sm btn-purple w-100">
                        + Add
                      </button>
                    </div>
                  </form>
                </div>

                {/* Assign Form */}
                <form onSubmit={handleAssignCandidate} className="p-3 rounded border bg-light mb-4">
                  <div className="small fw-bold text-navy mb-2">Assign to Candidate</div>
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
                        placeholder="Optional note"
                        value={assignNotes}
                        onChange={(e) => setAssignNotes(e.target.value)}
                      />
                      <button type="submit" className="btn btn-sm btn-purple flex-shrink-0">
                        Assign
                      </button>
                    </div>
                  </div>
                </form>

                {/* Assignments Table */}
                <h6 className="fw-bold text-navy mb-2">Assigned Candidates ({assignments.length})</h6>
                {assignments.length === 0 ? (
                  <p className="small text-muted mb-4">No candidates assigned to this assessment yet.</p>
                ) : (
                  <div className="table-responsive mb-4">
                    <table className="table table-sm align-middle small">
                      <thead>
                        <tr className="text-muted">
                          <th>Candidate</th>
                          <th>Status</th>
                          <th>Due Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignments.map((a) => (
                          <tr key={a.id}>
                            <td className="fw-semibold text-navy">{a.candidate?.fullName}</td>
                            <td>
                              <span className="badge badge-purple">{a.status}</span>
                            </td>
                            <td className="text-muted">
                              {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Graded Results Table */}
                <h6 className="fw-bold text-navy mb-2">Submitted Results ({results.length})</h6>
                {results.length === 0 ? (
                  <p className="small text-muted mb-0">No graded submissions recorded yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle small mb-0">
                      <thead>
                        <tr className="text-muted">
                          <th>Candidate</th>
                          <th>Marks</th>
                          <th>Percentage</th>
                          <th>Outcome</th>
                          <th>Submitted</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((r) => (
                          <tr key={r.id}>
                            <td className="fw-semibold text-navy">{r.candidate?.fullName}</td>
                            <td>
                              {r.score} / {r.maxScore}
                            </td>
                            <td className="fw-bold text-purple">{r.percentage}%</td>
                            <td>
                              <span className={`badge ${r.passed ? 'bg-success' : 'bg-secondary'}`}>
                                {r.passed ? 'Passed' : 'Not Passed'}
                              </span>
                            </td>
                            <td className="text-muted">
                              {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
