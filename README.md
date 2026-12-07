# NGO-PLATFORM — Humanitarian & Community Development Platform

Full-stack NGO & Humanitarian Management Platform combining international humanitarian architecture with grassroots institutional programs (**CEDIS**, **SAYN Wellness Centre**, **BCT Dyslexia Academy**, **SUGAM Development Mission**).

## Tech Stack
- **Frontend**: React 18, Vite, Bootstrap 5, React Router v6, Axios, `@supabase/supabase-js`
- **Backend**: Java 21, Spring Boot 3.x, Spring Security (Supabase JWT + local JWT fallback), Spring Data JPA, Hibernate (PostgreSQL + HikariCP), Spring Validation, Spring Mail, Springdoc OpenAPI (Swagger)
- **Database & Auth**: Supabase (Managed PostgreSQL 15+ with Row Level Security, `auth.users` -> `public.users` sync trigger, Transaction/Session Pooler)
- **Testing & DevOps**: JUnit 5, Mockito, Docker, Nginx

## Quick Start (Supabase Setup)

### 1. Create Supabase Project & Initialize Schema
1. Create a project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** and run:
   - [`database/supabase-schema.sql`](database/supabase-schema.sql) (tables, indexes, `auth.users` sync trigger, RLS policies)
   - [`database/supabase-seed.sql`](database/supabase-seed.sql) (roles, programmes, institutions, impact stats)
3. In **Authentication -> URL Configuration**, add:
   - Site URL: `http://localhost:5173`
   - Redirect URLs: `http://localhost:5173/**`

### 2. Configure Environment Files
Fill in your Supabase credentials in:
- [`.env`](.env) (root full-stack / Docker)
- [`backend/.env`](backend/.env) (Spring Boot — auto-imported via `spring.config.import`)
- [`frontend/.env`](frontend/.env) (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`)

> **Tip (Pooler URL):** Use Supabase's **Transaction Pooler** (`port 6543` with `?sslmode=require&prepareThreshold=0`) for high concurrency, or **Session Pooler** (`port 5432`) for persistent connections.

### 3. Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
- API Base URL: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`

### 4. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- Public Website: `http://localhost:5173`
- Admin Dashboard: `http://localhost:5173/admin`

### 5. Docker Compose
```bash
docker-compose up --build
```
