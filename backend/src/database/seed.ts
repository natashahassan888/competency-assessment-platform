import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import {
  Assessment,
  AssessmentAssignment,
  AssessmentDifficulty,
  AssignmentStatus,
  CandidateCompetency,
  CandidateProfile,
  Competency,
  EmploymentType,
  JobPosting,
  Question,
  QuestionType,
  RecruiterProfile,
  Skill,
  SkillCategory,
  User,
  UserRole,
} from './entities';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);

  const userRepo = dataSource.getRepository(User);
  const candRepo = dataSource.getRepository(CandidateProfile);
  const recRepo = dataSource.getRepository(RecruiterProfile);
  const catRepo = dataSource.getRepository(SkillCategory);
  const skillRepo = dataSource.getRepository(Skill);
  const compRepo = dataSource.getRepository(Competency);
  const candCompRepo = dataSource.getRepository(CandidateCompetency);
  const assessmentRepo = dataSource.getRepository(Assessment);
  const assignmentRepo = dataSource.getRepository(AssessmentAssignment);
  const questionRepo = dataSource.getRepository(Question);
  const jobRepo = dataSource.getRepository(JobPosting);

  console.log('Seeding SkillAssess AI database...');

  // 1. Seed Users
  const upsertUser = async (email: string, password: string, fullName: string, role: UserRole) => {
    let user = await userRepo.findOne({ where: { email } });
    if (!user) {
      user = await userRepo.save(
        userRepo.create({
          email,
          passwordHash: await bcrypt.hash(password, 10),
          fullName,
          role,
          isActive: true,
        }),
      );
    }
    return user;
  };

  await upsertUser('admin@skillassess.ai', 'Admin@12345', 'Platform Administrator', UserRole.ADMIN);
  const recruiter = await upsertUser('recruiter@techcorp.io', 'Recruiter@12345', 'Sarah Jenkins', UserRole.RECRUITER);
  const candidate = await upsertUser('candidate@skillassess.ai', 'Candidate@12345', 'Alex Rivera', UserRole.CANDIDATE);

  if (!(await recRepo.findOne({ where: { userId: recruiter.id } }))) {
    await recRepo.save(
      recRepo.create({
        userId: recruiter.id,
        companyName: 'TechCorp Global',
        companyWebsite: 'https://techcorp.example.com',
        industry: 'Cloud & AI Software',
        department: 'Engineering Recruitment',
        isVerified: true,
      }),
    );
  }

  if (!(await candRepo.findOne({ where: { userId: candidate.id } }))) {
    await candRepo.save(
      candRepo.create({
        userId: candidate.id,
        headline: 'Full-Stack TypeScript & PostgreSQL Developer',
        bio: 'Computer Science senior specializing in NestJS REST APIs, relational schemas, and React interfaces.',
        skills: ['TypeScript', 'React', 'NestJS', 'PostgreSQL', 'REST API'],
        experienceYears: 2.0,
        resumeText:
          'Built multi-tenant web applications using React, Bootstrap, NestJS, TypeORM, and PostgreSQL with JWT authentication.',
        portfolioUrl: 'https://github.com/alex-rivera-demo',
        readinessScore: 0,
        competencyLevel: 'FOUNDATIONAL',
      }),
    );
  }

  // 2. Seed Categories & Skills
  const categoriesData = [
    {
      name: 'Backend Engineering',
      slug: 'backend-engineering',
      description: 'Server-side architectures, REST APIs, authentication, and databases.',
      skills: ['TypeScript', 'NestJS', 'Node.js', 'PostgreSQL', 'TypeORM', 'REST API'],
    },
    {
      name: 'Frontend Engineering',
      slug: 'frontend-engineering',
      description: 'Modern UI architecture, state management, responsive design, and accessibility.',
      skills: ['React', 'Bootstrap', 'JavaScript', 'CSS3', 'Vite'],
    },
    {
      name: 'Applied AI & Data',
      slug: 'applied-ai-data',
      description: 'Machine learning pipelines, transformer embeddings, and FastAPI services.',
      skills: ['Python', 'FastAPI', 'Sentence Transformers', 'Scikit-learn', 'NLP'],
    },
  ];

  const categoryMap = new Map<string, SkillCategory>();
  for (const c of categoriesData) {
    let cat = await catRepo.findOne({ where: { slug: c.slug } });
    if (!cat) {
      cat = await catRepo.save(catRepo.create({ name: c.name, slug: c.slug, description: c.description }));
    }
    categoryMap.set(c.slug, cat);

    for (const sName of c.skills) {
      const sSlug = sName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!(await skillRepo.findOne({ where: { slug: sSlug } }))) {
        await skillRepo.save(
          skillRepo.create({
            name: sName,
            slug: sSlug,
            categoryId: cat.id,
            difficultyWeight: 1.1,
          }),
        );
      }
    }
  }

  // 3. Seed Structured Competencies
  const competenciesSeed = [
    {
      name: 'API Security & Backend Architecture',
      slug: 'api-security-backend-architecture',
      description:
        'Designing modular NestJS REST APIs with JWT authentication, role-based authorization guards, and DTO validation.',
      requiredSkills: ['NestJS', 'TypeScript', 'JWT', 'REST API', 'RBAC'],
      evidenceGuidelines: 'Describe REST APIs, authentication guards, and input validation pipelines you built.',
      categoryId: categoryMap.get('backend-engineering')?.id,
    },
    {
      name: 'Relational Database Modeling & PostgreSQL',
      slug: 'relational-database-modeling-postgresql',
      description:
        'Normalized relational schema design, TypeORM relationships, B-tree indexing, and SQL injection prevention.',
      requiredSkills: ['PostgreSQL', 'TypeORM', 'SQL', 'Indexing'],
      evidenceGuidelines: 'Provide schema entities, foreign-key relationships, or query tuning examples.',
      categoryId: categoryMap.get('backend-engineering')?.id,
    },
    {
      name: 'Semantic NLP & Applied Machine Learning',
      slug: 'semantic-nlp-applied-machine-learning',
      description:
        'Building Python FastAPI microservices with Sentence Transformers embeddings, cosine similarity, and Scikit-learn pipelines.',
      requiredSkills: ['Python', 'FastAPI', 'Sentence Transformers', 'Scikit-learn', 'Cosine Similarity'],
      evidenceGuidelines: 'Share experience building local transformer inference, vector similarity, or ML classifiers.',
      categoryId: categoryMap.get('applied-ai-data')?.id,
    },
    {
      name: 'Responsive Frontend Engineering',
      slug: 'responsive-frontend-engineering',
      description:
        'Building accessible React and Bootstrap interfaces with client-side routing, state management, and form validation.',
      requiredSkills: ['React', 'Bootstrap', 'Vite', 'TypeScript'],
      evidenceGuidelines: 'Describe responsive single-page applications and role-based UI flows.',
      categoryId: categoryMap.get('frontend-engineering')?.id,
    },
  ];

  const compMap = new Map<string, Competency>();
  for (const item of competenciesSeed) {
    let comp = await compRepo.findOne({ where: { slug: item.slug } });
    if (!comp) {
      comp = await compRepo.save(compRepo.create(item));
    }
    compMap.set(item.slug, comp);
  }

  // Seed candidate competency evidence for Backend & Frontend (leaving AI/ML as an authentic gap)
  const apiComp = compMap.get('api-security-backend-architecture');
  if (apiComp && !(await candCompRepo.findOne({ where: { candidateId: candidate.id, competencyId: apiComp.id } }))) {
    await candCompRepo.save(
      candCompRepo.create({
        candidateId: candidate.id,
        competencyId: apiComp.id,
        selfLevel: 'INTERMEDIATE',
        evidenceSummary: 'Implemented NestJS controllers, Passport JWT strategy, and role guards for multi-role apps.',
        relatedSkills: ['NestJS', 'TypeScript', 'REST API'],
      }),
    );
  }

  // 4. Seed Assessments, Competency Links & Questions
  const dbComp = compMap.get('relational-database-modeling-postgresql');
  const aiComp = compMap.get('semantic-nlp-applied-machine-learning');
  const feComp = compMap.get('responsive-frontend-engineering');

  let backendAssessment = await assessmentRepo.findOne({
    where: { title: 'Full-Stack NestJS & PostgreSQL Competency' },
    relations: ['competencies'],
  });

  if (backendAssessment && (!backendAssessment.competencies || backendAssessment.competencies.length === 0)) {
    backendAssessment.competencies = [apiComp, dbComp].filter((c): c is Competency => Boolean(c));
    if (!backendAssessment.instructions) {
      backendAssessment.instructions =
        'Answer all objective and written questions within the time limit. Objective questions are graded automatically on submission.';
    }
    await assessmentRepo.save(backendAssessment);
  }

  if (!backendAssessment) {
    backendAssessment = await assessmentRepo.save(
      assessmentRepo.create({
        title: 'Full-Stack NestJS & PostgreSQL Competency',
        description:
          'Evaluates practical knowledge of TypeScript APIs, JWT authorization, PostgreSQL indexing, and architectural reasoning.',
        instructions:
          'Answer all objective and written questions within the time limit. Objective questions are graded automatically on submission.',
        durationMinutes: 25,
        passingScore: 70,
        difficulty: AssessmentDifficulty.INTERMEDIATE,
        tags: ['NestJS', 'PostgreSQL', 'TypeScript', 'JWT'],
        isPublished: true,
        categoryId: categoryMap.get('backend-engineering')?.id,
        competencies: [apiComp, dbComp].filter((c): c is Competency => Boolean(c)),
        createdById: recruiter.id,
      }),
    );

    await questionRepo.save([
      questionRepo.create({
        assessmentId: backendAssessment.id,
        prompt: 'Which NestJS construct is specifically designed to enforce role-based access control before a route handler executes?',
        type: QuestionType.MCQ,
        options: ['Interceptor', 'Guard', 'Pipe', 'Exception Filter'],
        correctAnswer: 'Guard',
        points: 20,
        orderIndex: 0,
      }),
      questionRepo.create({
        assessmentId: backendAssessment.id,
        prompt: 'In PostgreSQL, which index type is used by default when running CREATE INDEX?',
        type: QuestionType.MCQ,
        options: ['GIN', 'Hash', 'B-tree', 'BRIN'],
        correctAnswer: 'B-tree',
        points: 20,
        orderIndex: 1,
      }),
      questionRepo.create({
        assessmentId: backendAssessment.id,
        prompt: 'Why should passwords always be salted and hashed with bcrypt or Argon2 instead of plain SHA-256?',
        type: QuestionType.SHORT_ANSWER,
        options: [],
        correctAnswer:
          'Bcrypt is intentionally slow and includes a unique per-user salt, preventing rainbow table attacks and slowing down brute-force cracking.',
        rubricKeywords: ['salt', 'slow', 'rainbow', 'brute', 'hash'],
        points: 30,
        orderIndex: 2,
      }),
      questionRepo.create({
        assessmentId: backendAssessment.id,
        prompt: 'Explain how TypeORM prevents SQL injection when querying PostgreSQL.',
        type: QuestionType.SHORT_ANSWER,
        options: [],
        correctAnswer:
          'TypeORM uses parameterized queries and bound parameters so user input is treated as data rather than executable SQL syntax.',
        rubricKeywords: ['parameterized', 'parameters', 'escape', 'sql injection', 'data'],
        points: 30,
        orderIndex: 3,
      }),
    ]);
  }

  let aiAssessment = await assessmentRepo.findOne({
    where: { title: 'Applied Machine Learning & FastAPI Fundamentals' },
    relations: ['competencies'],
  });

  if (aiAssessment && (!aiAssessment.competencies || aiAssessment.competencies.length === 0)) {
    aiAssessment.competencies = [aiComp].filter((c): c is Competency => Boolean(c));
    if (!aiAssessment.instructions) {
      aiAssessment.instructions =
        'Complete every question independently. Short-answer responses are evaluated against technical rubric concepts.';
    }
    await assessmentRepo.save(aiAssessment);
  }

  if (!aiAssessment) {
    aiAssessment = await assessmentRepo.save(
      assessmentRepo.create({
        title: 'Applied Machine Learning & FastAPI Fundamentals',
        description:
          'Tests core Scikit-learn modeling workflows, Sentence Transformer semantic embeddings, and FastAPI service design.',
        instructions:
          'Complete every question independently. Short-answer responses are evaluated against technical rubric concepts.',
        durationMinutes: 20,
        passingScore: 70,
        difficulty: AssessmentDifficulty.INTERMEDIATE,
        tags: ['Python', 'FastAPI', 'Sentence Transformers', 'Scikit-learn'],
        isPublished: true,
        categoryId: categoryMap.get('applied-ai-data')?.id,
        competencies: [aiComp].filter((c): c is Competency => Boolean(c)),
        createdById: recruiter.id,
      }),
    );

    await questionRepo.save([
      questionRepo.create({
        assessmentId: aiAssessment.id,
        prompt: 'What is the primary role of StandardScaler inside a Scikit-learn Pipeline?',
        type: QuestionType.MCQ,
        options: [
          'Encode categorical strings into integers',
          'Standardize features by removing the mean and scaling to unit variance',
          'Reduce dimensionality using PCA',
          'Split data into train and test folds',
        ],
        correctAnswer: 'Standardize features by removing the mean and scaling to unit variance',
        points: 25,
        orderIndex: 0,
      }),
      questionRepo.create({
        assessmentId: aiAssessment.id,
        prompt: 'Why does FastAPI rely on Pydantic models for request and response schemas?',
        type: QuestionType.MCQ,
        options: [
          'To compile Python into C++ binaries',
          'For automatic runtime data validation, serialization, and OpenAPI docs',
          'To replace PostgreSQL migrations',
          'To train neural networks on GPU',
        ],
        correctAnswer: 'For automatic runtime data validation, serialization, and OpenAPI docs',
        points: 25,
        orderIndex: 1,
      }),
      questionRepo.create({
        assessmentId: aiAssessment.id,
        prompt: 'Explain how Sentence Transformers (all-MiniLM-L6-v2) and cosine similarity compute semantic competency alignment.',
        type: QuestionType.SHORT_ANSWER,
        options: [],
        correctAnswer:
          'The transformer encodes candidate evidence and competency descriptions into dense vector embeddings, and cosine similarity measures semantic closeness regardless of exact wording.',
        rubricKeywords: ['embedding', 'vector', 'cosine', 'similarity', 'semantic'],
        points: 50,
        orderIndex: 2,
      }),
    ]);
  }

  let frontendAssessment = await assessmentRepo.findOne({
    where: { title: 'Responsive React & Bootstrap UI Engineering' },
  });

  if (!frontendAssessment) {
    frontendAssessment = await assessmentRepo.save(
      assessmentRepo.create({
        title: 'Responsive React & Bootstrap UI Engineering',
        description:
          'Assesses component architecture, React Router protected routes, Bootstrap responsive grids, and accessible form handling.',
        instructions: 'Select the best answer for each objective question.',
        durationMinutes: 15,
        passingScore: 70,
        difficulty: AssessmentDifficulty.BEGINNER,
        tags: ['React', 'Bootstrap', 'Vite', 'TypeScript'],
        isPublished: true,
        categoryId: categoryMap.get('frontend-engineering')?.id,
        competencies: [feComp].filter((c): c is Competency => Boolean(c)),
        createdById: recruiter.id,
      }),
    );

    await questionRepo.save([
      questionRepo.create({
        assessmentId: frontendAssessment.id,
        prompt: 'In Bootstrap 5, which grid breakpoint class targets medium screens (>= 768px) and above?',
        type: QuestionType.MCQ,
        options: ['col-xs-6', 'col-md-6', 'col-sm-only-6', 'grid-md-6'],
        correctAnswer: 'col-md-6',
        points: 50,
        orderIndex: 0,
      }),
      questionRepo.create({
        assessmentId: frontendAssessment.id,
        prompt: 'Why must role-based permissions always be enforced on the backend even when routes are guarded in React?',
        type: QuestionType.MCQ,
        options: [
          'React cannot render conditional routes',
          'Client-side JavaScript can be inspected or bypassed, so the API server must validate JWTs and roles',
          'Bootstrap hides buttons automatically',
          'Vite strips React Router guards in production',
        ],
        correctAnswer:
          'Client-side JavaScript can be inspected or bypassed, so the API server must validate JWTs and roles',
        points: 50,
        orderIndex: 1,
      }),
    ]);
  }

  // 5. Seed Assessment Assignment for Candidate
  if (
    !(await assignmentRepo.findOne({
      where: { assessmentId: backendAssessment.id, candidateId: candidate.id },
    }))
  ) {
    await assignmentRepo.save(
      assignmentRepo.create({
        assessmentId: backendAssessment.id,
        candidateId: candidate.id,
        assignedById: recruiter.id,
        status: AssignmentStatus.ASSIGNED,
        notes: 'Initial technical competency evaluation for TechCorp Global.',
      }),
    );
  }

  // 6. Seed Job Postings
  if ((await jobRepo.count()) === 0) {
    await jobRepo.save([
      jobRepo.create({
        title: 'Full-Stack Software Engineer (React & NestJS)',
        companyName: 'TechCorp Global',
        location: 'Remote / Hybrid',
        employmentType: EmploymentType.FULL_TIME,
        description:
          'Build scalable assessment SaaS features with React, Bootstrap, NestJS, TypeORM, and PostgreSQL.',
        requiredSkills: ['TypeScript', 'React', 'NestJS', 'PostgreSQL', 'REST API'],
        minExperienceYears: 1.5,
        minCompetencyScore: 65,
        salaryRange: '$85,000 - $115,000',
        isActive: true,
        recruiterId: recruiter.id,
        linkedAssessmentId: backendAssessment.id,
      }),
    ]);
  }

  console.log('Seed completed successfully!');
  await app.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
