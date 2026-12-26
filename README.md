# SkillAssess AI

Use the **SkillAssess.zip** release asset for the complete integrated demo. The release branch keeps assessment and attempt edits separate for their owner. To reconstruct from a clean release branch use git apply --check Tayyaba.patch then git apply Tayyaba.patch once. Skip this when using the ZIP.

## Windows setup

Install Node 24 LTS, Python 3.12 and PostgreSQL 16 with command line tools. No Docker or pgAdmin required. Open the folder containing backend, frontend and ai-service. In a new PowerShell window for each step start from that same folder.

1. Enter ai-service and follow its README to train once and start Python.
2. Prepare a **new** local database. If psql is missing from PATH use the full path to PostgreSQL/16/bin/psql.exe.

        psql -U postgres -c "CREATE DATABASE skillassess_lab"
        cd backend
        npm.cmd ci
        Copy-Item .env.example .env
        notepad .env

   Set DB_NAME=skillassess_lab and DB_PASSWORD to your PostgreSQL password. Replace JWT_SECRET with a random private value. Leave DB_SYNCHRONIZE=true only for this fresh demo database. Save then run

        npm.cmd run seed
        npm.cmd run build
        npm.cmd run start:prod

3. Start React

        cd frontend
        npm.cmd ci
        npm.cmd run dev -- --port 5173 --strictPort

Visit http://localhost:5173 and http://localhost:3000/api/docs. On later runs skip setup, training and seed. Restart Python, backend and frontend. If requests fail check localhost:8000/health and the Nest console first. PUBLIC_URL on the backend controls QR links. Use a reachable HTTPS address for phone scanning and configure CORS_ORIGIN and VITE_API_URL accordingly.

| Role | Local email | Local password |
|---|---|---|
|Candidate|candidate@skillassess.ai|Candidate@12345|
|Recruiter|recruiter@techcorp.io|Recruiter@12345|
|Admin|admin@skillassess.ai|Admin@12345|

## Demo

Open three separate browser profiles. Admin sets the certificate design. Recruiter creates a test with a scenario, MCQ and the fixed SQL task. Candidate answers and submits. Recruiter refreshes Assessments and publishes written marks. Candidate downloads one PDF and checks its code. Admin can revoke it. For the SQL task use SELECT region FROM reports ORDER BY total DESC LIMIT 1. Do not change a live test after candidates start.

The Postman collection records the local integration sequence. Login scripts set tokens. Replace example IDs with fresh response IDs before replay, including question and answer IDs. Use disposable data. backend/schema.sql documents a blank schema, not a migration. Never seed or auto-sync an existing installation. Before public use provide migrations, secrets, TLS, upload hardening, isolation of worker and Python services, rate limits, private staff onboarding and a privacy review. No hosted deployment is included.
