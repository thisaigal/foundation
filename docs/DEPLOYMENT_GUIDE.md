# Deployment Guide

## Deploy the frontend to Vercel

Vercel hosts the Vite/React frontend. In the Vercel project settings:

1. Import this repository and set **Root Directory** to `frontend`.
2. Use the Vite defaults, or set:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
3. Add these environment variables for Production (and Preview if needed):
   - `VITE_SUPABASE_URL`: the Supabase project URL, without `/rest/v1`.
   - `VITE_SUPABASE_ANON_KEY`: the Supabase publishable key (or legacy anon key). This is public in a browser; never use the secret/service-role key here.
   - `VITE_API_BASE_URL`: the public URL of the deployed Spring Boot API, including `/api/v1`, for example `https://api.example.com/api/v1`.
4. Deploy. The `frontend/vercel.json` rewrite sends client-side React Router paths back to `index.html`.

The Vercel deployment does not run the Java/Spring Boot backend. Deploy `backend` separately to a Java/container host that supports Spring Boot (the repository includes `deployment/Dockerfile.backend`). Set `VITE_API_BASE_URL` to that backend's public URL.

On the backend host, configure the database, Supabase, JWT, and other required settings from the root `.env.example` as environment variables. Set `CORS_ORIGINS` to the exact Vercel site origin, such as `https://your-project.vercel.app` (no path). Keep backend secrets on that host; do not add them as `VITE_` variables in Vercel.

In Supabase **Authentication → URL Configuration**, set the Site URL to the deployed frontend URL and add the deployed URL (including the `/login` redirect used by signup) to the allowed redirect URLs. Add any preview domain you intend to use as well.

## Deploy with Docker Compose

For deployments where you host both services yourself:

1. Copy `.env.example` to `.env` and set the required database, Supabase, JWT, mail, and payment values.
2. Build and run with Docker Compose: `docker-compose up --build -d`.
3. Verify Swagger UI at `http://localhost:8080/swagger-ui/index.html` and the frontend at `http://localhost:80`.
