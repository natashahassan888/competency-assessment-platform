// Identical rules in React and Nest. Nest also checks DTO types and access.
export const certificateId =
  /^SA-(?:[0-9]{4}-[A-F0-9]{8}|[A-F0-9]{8}-(?:[A-F0-9]{4}-){3}[A-F0-9]{12})$/i;
const namePattern =
  /^\p{L}[\p{L}\p{M}]*(?:(?:\. ?|[ ’'‐-])\p{L}[\p{L}\p{M}]*)*\.?$/u;
const letter = /\p{L}/u;
const sizes: Record<string, number> = {
  fullName: 150,
  email: 180,
  candidateEmail: 180,
  headline: 180,
  companyName: 180,
  portfolioUrl: 300,
  companyWebsite: 300,
  industry: 100,
  department: 100,
  name: 120,
  title: 180,
  location: 120,
  salaryRange: 120,
  bio: 2000,
  resumeText: 10000,
  prompt: 3000,
  correctAnswer: 3000,
  selectedOption: 500,
  textResponse: 10000,
  feedback: 1500,
  description: 4000,
  instructions: 3000,
  notes: 2000,
  coverNote: 3000,
  recruiterNotes: 2000,
  evidenceSummary: 3000,
  evidenceGuidelines: 3000,
  heading: 54,
  statement: 105,
  issuer: 56,
  signer: 48,
  position: 48,
};
const optional = [
  'bio',
  'resumeText',
  'portfolioUrl',
  'companyWebsite',
  'headline',
  'coverNote',
  'notes',
  'instructions',
  'recruiterNotes',
  'evidenceSummary',
  'evidenceGuidelines',
  'department',
  'industry',
  'salaryRange',
  'textResponse',
  'selectedOption',
];
const ranges: Record<string, number[]> = {
  durationMinutes: [5, 180],
  passingScore: [10, 100],
  attemptLimit: [1, 10],
  points: [1, 100],
  minCompetencyScore: [0, 100],
  experienceYears: [0, 80],
  minExperienceYears: [0, 80],
  days: [1, 3650],
  nameSize: [18, 48],
  orderIndex: [0, 10000],
};

export function fieldError(key: string, value: any, signup = false): string {
  const label = key.replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase());
  if (value === undefined) return '';
  if (
    [
      'isPublished',
      'isActive',
      'isVerified',
      'isRevoked',
      'certify',
      'basics',
    ].includes(key) &&
    typeof value !== 'boolean'
  )
    return 'Select a valid option.';
  if (
    key === 'difficultyWeight' &&
    (!Number.isFinite(value) || value < 0.5 || value > 2)
  )
    return 'Weight must be between 0.5 and 2.';
  if (key === 'color' && !/^#[0-9a-f]{6}$/i.test(value))
    return 'Select a six-digit ink colour.';
  if (
    ['signature', 'logo'].includes(key) &&
    value !== '' &&
    (typeof value !== 'string' ||
      value.length > 44022 ||
      !value.startsWith('data:image/png;base64,iVBORw0KGgo'))
  )
    return 'Select a PNG up to 32 KB.';
  if (key === 'description' && value === '') return '';
  if (
    key === 'selfLevel' &&
    typeof value === 'string' &&
    !['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(value)
  )
    return 'Choose a valid level.';

  if (value === null)
    return ['categoryId', 'linkedAssessmentId'].includes(key)
      ? ''
      : 'Enter a valid ' + label + '.';
  if (Object.prototype.hasOwnProperty.call(ranges, key)) {
    const [min, max] = ranges[key];
    if (
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      !Number.isInteger(value * (key === 'experienceYears' ? 2 : 1))
    )
      return (
        'Use ' +
        min +
        ' to ' +
        max +
        ' for ' +
        label +
        (key === 'experienceYears'
          ? ' in half-year steps.'
          : ' in whole numbers.')
      );
  }
  if (
    [
      'skills',
      'relatedSkills',
      'requiredSkills',
      'rubricKeywords',
      'tags',
      'options',
    ].includes(key)
  ) {
    const isOption = key === 'options';
    if (!Array.isArray(value) || value.length > (isOption ? 10 : 40))
      return 'Too many or invalid ' + label + '.';
    if (key === 'requiredSkills' && !value.length)
      return 'Add a required skill.';
    const seen = new Set<string>();
    for (const raw of value) {
      if (
        typeof raw !== 'string' ||
        !raw.trim() ||
        raw.length > (isOption ? 500 : 60)
      )
        return 'Check the length of each entry in ' + label + '.';
      if (
        key.toLowerCase().includes('skills') &&
        (!letter.test(raw) || !/^[\p{L}\p{M}\d .+#&()'’/,_:-]+$/u.test(raw))
      )
        return 'Use a skill name such as C++, SQL or Project management.';
      const id = raw.normalize('NFKC').trim().toLowerCase();
      if (seen.has(id)) return 'Remove duplicate ' + label + '.';
      seen.add(id);
    }
  }
  if (typeof value !== 'string') return '';
  const t = value.trim();
  if (key === 'password') {
    if (!t || value.length > 256) return 'Enter a password.';
    if (
      signup &&
      (value.length < 10 ||
        new TextEncoder().encode(value).length > 72 ||
        !/[A-Z]/.test(value) ||
        !/[a-z]/.test(value) ||
        !/[0-9]/.test(value) ||
        !/[^a-zA-Z0-9\s]/.test(value) ||
        value !== t)
    )
      return 'Use 10+ characters with upper and lowercase letters, a number and a symbol. No outer spaces. Maximum 72 bytes.';
    return '';
  }
  if (!value && optional.includes(key)) return '';
  if (
    Object.prototype.hasOwnProperty.call(sizes, key) &&
    (!t ||
      value.length > sizes[key] ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value))
  )
    return 'Enter ' + label + ' (up to ' + sizes[key] + ' characters).';
  if (
    key === 'fullName' &&
    (!namePattern.test(t) ||
      t !== value ||
      (t.match(/\p{L}/gu) || []).length < 2)
  )
    return 'Use at least two letters in your name. Spaces, initials, hyphens and apostrophes are allowed.';
  if (
    ['email', 'candidateEmail'].includes(key) &&
    (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value) || value.includes('..'))
  )
    return 'Enter a valid email address.';
  if (
    [
      'headline',
      'companyName',
      'industry',
      'department',
      'title',
      'name',
      'location',
      'signer',
      'position',
      'issuer',
      'heading',
      'statement',
    ].includes(key) &&
    (!letter.test(t) || t.length < 2)
  )
    return 'Enter a meaningful ' + label + ' with letters.';
  if (['portfolioUrl', 'companyWebsite'].includes(key)) {
    try {
      const url = new URL(t);
      if (
        !/^https?:\/\//i.test(t) ||
        !url.hostname.includes('.') ||
        url.username ||
        url.password ||
        /\s/.test(value)
      )
        throw Error();
    } catch {
      return 'Enter a full web address such as https://example.com.';
    }
  }
  if (key === 'dueDate' && !(Date.parse(value) > Date.now()))
    return 'Choose a future deadline.';
  if (key === 'salaryRange' && !/\d/.test(t))
    return 'Include an amount in the salary range.';
  return '';
}

// Check nested questions as well as top-level form fields.
export function formError(data: any, signup = false, depth = 0): string {
  if (!data || typeof data !== 'object') return '';
  if (depth > 5) return 'Invalid nested data.';
  if (
    data.questions !== undefined &&
    Array.isArray(data.questions) &&
    data.questions.some(
      (q: any) => !q || typeof q !== 'object' || Array.isArray(q),
    )
  )
    return 'Invalid question.';
  if (
    data.answers !== undefined &&
    Array.isArray(data.answers) &&
    data.answers.some(
      (q: any) => !q || typeof q !== 'object' || Array.isArray(q),
    )
  )
    return 'Invalid answer.';
  if (signup && data.role === 'RECRUITER' && !data.companyName)
    return 'Enter your organisation name.';
  if (
    data.type === 'MCQ' &&
    (!Array.isArray(data.options) ||
      data.options.length < 2 ||
      (data.correctAnswer !== undefined &&
        !data.options.includes(data.correctAnswer)))
  )
    return 'Provide at least two distinct options and select an exact matching answer.';
  if (
    Array.isArray(data.questions) &&
    !data.questions.length &&
    data.isPublished
  )
    return 'Add a question before publishing.';
  if (
    data.marks &&
    Object.values(data.marks).some(
      (x) =>
        typeof x !== 'number' ||
        !Number.isFinite(x) ||
        x < 0 ||
        x > 100 ||
        !Number.isInteger(x * 2),
    )
  )
    return 'Enter marks in half-point steps.';
  for (const [key, v] of Object.entries(data)) {
    const error = fieldError(key, v, signup);
    if (error) return error;
    if (Array.isArray(v)) {
      if (v.length > 200) return 'Use at most 200 entries.';
      if (
        key === 'answers' &&
        new Set(v.map((a) => a?.questionId)).size !== v.length
      )
        return 'Duplicate question ID.';
      for (const row of v) {
        const nested = formError(row, false, depth + 1);
        if (nested) return nested;
      }
    }
  }
  return '';
}
