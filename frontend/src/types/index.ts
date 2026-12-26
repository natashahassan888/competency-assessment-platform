export type UserRole = 'CANDIDATE' | 'RECRUITER' | 'ADMIN';

export interface CandidateProfile {
  id: string;
  headline: string;
  bio: string;
  skills: string[];
  experienceYears: number;
  resumeText: string;
  portfolioUrl?: string;
  readinessScore: number;
  competencyLevel: string;
}

export interface RecruiterProfile {
  id: string;
  companyName: string;
  companyWebsite?: string;
  industry: string;
  department: string;
  isVerified: boolean;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  candidateProfile?: CandidateProfile;
  recruiterProfile?: RecruiterProfile;
  certificates?: Certificate[];
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  difficultyWeight: number;
  categoryId: string;
  category?: { id: string; name: string };
}

export interface SkillCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  skills?: Skill[];
}

export interface Competency {
  id: string;
  name: string;
  slug: string;
  description: string;
  requiredSkills: string[];
  evidenceGuidelines: string;
  categoryId?: string;
  category?: SkillCategory;
}

export interface CandidateCompetency {
  id: string;
  competencyId: string;
  competency: Competency;
  selfLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  evidenceSummary: string;
  relatedSkills: string[];
  updatedAt: string;
}

export interface CompetencyMatchItem {
  competency_id: string;
  competency_name: string;
  category: string;
  similarity_score: number;
  status: 'STRONG_MATCH' | 'PARTIAL_MATCH' | 'GAP';
  matched_evidence: Array<{ label: string; similarity: number }>;
  missing_requirements: string[];
  explanation: string;
}

export interface AiCompetencyMatchResponse {
  model_name: string;
  overall_alignment_score: number;
  matched_competencies: CompetencyMatchItem[];
  competency_gaps: CompetencyMatchItem[];
  summary: string;
}

export interface AiAssessmentRecommendation {
  assessment_id: string;
  title: string;
  relevance_score: number;
  matched_gaps: string[];
  reason: string;
  assessment?: Assessment;
}

export interface AiRecommendationsResponse {
  model_name: string;
  competency_gaps: CompetencyMatchItem[];
  recommendations: AiAssessmentRecommendation[];
  message?: string;
}

export interface Question {
  id: string;
  prompt: string;
  type: 'MCQ' | 'SHORT_ANSWER' | 'SCENARIO' | 'SQL';
  options: string[];
  correctAnswer?: string;
  rubricKeywords?: string[];
  points: number;
  orderIndex: number;
}

export interface Assessment {
  id: string;
  title: string;
  description: string;
  instructions: string;
  durationMinutes: number;
  passingScore: number;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  tags: string[];
  isPublished: boolean;
  category?: SkillCategory;
  competencies?: Competency[];
  createdBy?: { id: string; fullName: string };
  questionCount?: number;
  questions?: Question[];
  createdAt: string;
}

export interface AssessmentAssignment {
  id: string;
  assessmentId: string;
  candidateId: string;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  dueDate?: string;
  notes?: string;
  assignedAt: string;
  completedAt?: string;
  assessment?: Assessment;
  candidate?: User;
  assignedBy?: User;
}

export interface AiMatchResult {
  match_score: number;
  skill_overlap_score: number;
  semantic_similarity_score: number;
  experience_alignment_score: number;
  competency_alignment_score: number;
  matched_skills: string[];
  missing_skills: string[];
  recommendation_tier: string;
  explanation: string;
}

export interface JobPosting {
  id: string;
  title: string;
  companyName: string;
  location: string;
  employmentType: string;
  description: string;
  requiredSkills: string[];
  minExperienceYears: number;
  minCompetencyScore: number;
  salaryRange?: string;
  isActive: boolean;
  linkedAssessmentId?: string;
  linkedAssessment?: Assessment;
  applicationCount?: number;
  aiMatch?: AiMatchResult;
  myApplication?: JobApplication | null;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobPostingId: string;
  candidateId: string;
  status: 'APPLIED' | 'SHORTLISTED' | 'TESTING' | 'INTERVIEW' | 'OFFERED' | 'REJECTED';
  matchScore: number;
  aiMatchBreakdown?: AiMatchResult;
  coverNote?: string;
  recruiterNotes?: string;
  appliedAt: string;
  jobPosting?: JobPosting;
  candidate?: User;
}

export interface Certificate {
  expiresAt?: string;
  id: string;
  certificateCode: string;
  title: string;
  scorePercentage: number;
  competencyTier: string;
  isRevoked: boolean;
  issuedAt: string;
  assessment?: Assessment;
  candidate?: User;
}

export interface AttemptAnswer {
  id: string;
  questionId: string;
  selectedOption?: string;
  textResponse?: string;
  isCorrect: boolean;
  earnedPoints: number;
  aiFeedback?: {
    percentage: number;
    matched_keywords: string[];
    missing_keywords: string[];
    feedback: string;
  };
  question?: Question;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  status: 'IN_PROGRESS' | 'GRADED' | 'REVIEW';
  deadline?: string;
  draft?: Array<{ questionId: string; selectedOption?: string; textResponse?: string }>;
  startedAt: string;
  submittedAt?: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  aiAnalysis?: {
    competency_level: string;
    confidence: number;
    readiness_score: number;
    percentile_estimate: number;
    strengths: string[];
    growth_areas: string[];
    summary: string;
  };
  assessment?: Assessment;
  candidate?: User;
  answers?: AttemptAnswer[];
  certificate?: Certificate | null;
}
