# SkillAssess AI

**Competency Assessment, Recruitment Testing and Certification Platform**

SkillAssess AI is a full-stack competency assessment and certification platform built with three decoupled services:

1. **Frontend (`frontend/`)**: React.js + Vite + Bootstrap 5 responsive web portal (Navy Blue, White & Purple corporate theme).
2. **Backend (`backend/`)**: Node.js + NestJS REST API with PostgreSQL + TypeORM, JWT authentication, and Role-Based Access Control (`CANDIDATE`, `RECRUITER`/Organization, `ADMIN`).
3. **AI Service (`ai-service/`)**: Python + FastAPI + Sentence Transformers (`all-MiniLM-L6-v2`) + Scikit-learn microservice running locally with zero paid API keys.

---

## Core Capabilities

| Role | Capabilities |
| :--- | :--- |
| **Candidate** | Maintain profile & skills, associate evidence with competencies, view `all-MiniLM-L6-v2` semantic competency matches and gaps, view AI-recommended published assessments, take assigned & timed assessments, view results, and earn verifiable certificates. |
| **Organization (`RECRUITER`)** | Manage organization profile, define competencies, create/edit/publish assessments with competency links & instructions, assign assessments to candidates, monitor assignment progress & results, and inspect issued certificates. |
| **Administrator (`ADMIN`)** | Monitor platform analytics & audit logs, manage users & verify organizations, curate skill categories/skills/competencies, and govern or revoke certificates. |

---

## Quick Start (Local Development)

### 1. Database Setup

Create a PostgreSQL database named `skillassess_ai` and set `DB_PASSWORD` in `backend/.env`:

```sql
CREATE DATABASE skillassess_ai;
```

### 2. AI Service (`ai-service/`)

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 3. Backend (`backend/`)

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run seed
npm run start:dev
```

Swagger documentation: `http://localhost:3000/api/docs`

### 4. Frontend (`frontend/`)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Application URL: `http://localhost:5173`

---

## Two-Contributor Git Workflow

Branches:
- `main` — Shared reviewed baseline
- `natasha` — `Natasha.h <Natashahassan888@gmail.com>`
- `Tayyaba` — `Tayyaba <tayyabaniazi506@gmail.com>`

Local branch-specific identity is configured via `.git/config` (`includeIf.onbranch`) without altering your global Git identity. When working on your branch:

```powershell
git checkout natasha   # or: git checkout Tayyaba
git config user.name   # verify branch author name
git config user.email  # verify branch author email
```

If an explicit per-commit author flag is ever needed:

```powershell
git commit --author="Natasha.h <Natashahassan888@gmail.com>" -m "Your commit message"
git commit --author="Tayyaba <tayyabaniazi506@gmail.com>" -m "Your commit message"
```

---

## Default Seed Accounts (Development Only)

- **Administrator**: `admin@skillassess.ai` / `Admin@12345`
- **Organization / Recruiter**: `recruiter@techcorp.io` / `Recruiter@12345`
- **Candidate**: `candidate@skillassess.ai` / `Candidate@12345`
