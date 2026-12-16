# SkillAssess AI — NestJS Backend API

NestJS REST API backed by PostgreSQL + TypeORM with JWT authentication, RBAC (`CANDIDATE`, `RECRUITER`, `ADMIN`), Swagger OpenAPI docs (`/api/docs`), and integration with the Python FastAPI AI microservice.

## Setup

```powershell
npm install
Copy-Item .env.example .env
# Update DB_PASSWORD and JWT_SECRET in .env
npm run seed
npm run start:dev
```
