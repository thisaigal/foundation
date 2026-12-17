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
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: the Supabase publishable key (preferred), or `VITE_SUPABASE_ANON_KEY` for the legacy anon key. These keys are public in a browser; never use the secret/service-role key here.
   - `VITE_API_BASE_URL`: the public URL of the deployed Spring Boot API, including `/api/v1`, for example `https://api.example.com/api/v1`.
4. Deploy. The `frontend/vercel.json` rewrite sends client-side React Router paths back to `index.html`.

The Vercel deployment does not run the Java/Spring Boot backend. Deploy `backend` separately to a Java/container host that supports Spring Boot (the repository includes `deployment/Dockerfile.backend`). Set `VITE_API_BASE_URL` to that backend's public URL.

This repository is a Vite/React SPA, not a Next.js App Router project. Use `VITE_*` variables and the existing `@supabase/supabase-js` browser client; Next.js-only `@supabase/ssr`, server component helpers, and middleware are not applicable here.

On the backend host, configure the database, Supabase, JWT, and other required settings from the root `.env.example` as environment variables. Set `CORS_ORIGINS` to the exact Vercel site origin, such as `https://your-project.vercel.app` (no path). Keep backend secrets on that host; do not add them as `VITE_` variables in Vercel.

For PostgreSQL, copy the JDBC **Session pooler** connection string (port `5432`) from Supabase's Connect panel into `SUPABASE_DB_URL`. Include `sslmode=require`; URL-encode reserved characters in the password. Keep the complete URL in the ignored local `.env` or the backend host's secret environment, never in source control. The app uses the existing `public` schema because its migrations, Supabase Data API, and access policies depend on it; do not change Hibernate's default schema to `app` without migrating those tables and policies. Development uses `ddl-auto=update`; production remains `validate`.

For Razorpay checkout, set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the backend host. The server creates INR orders, verifies the checkout signature, and confirms the payment is captured before marking a donation successful. Do not put the key secret in Vercel or expose it in a `VITE_` variable. `RAZORPAY_WEBHOOK_SECRET` is optional and is separate from the API key secret; configure it only if Razorpay webhooks are enabled.

The current checkout supports one-time donations only. Vercel hosts the frontend, not the Spring Boot payment API, so a publicly reachable backend and its URL in `VITE_API_BASE_URL` are required for live payments.

For admin invitations, configure these additional backend environment variables:

- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role/secret key. It is only used by the backend to send Auth invitations and must never be exposed as a `VITE_` variable or committed to source control.
- `INITIAL_SUPER_ADMIN_EMAIL`: the email address that is allowed to receive the one-time initial Super Admin invitation.
- `FRONTEND_URL`: the exact public frontend origin, such as `https://your-project.vercel.app` (no trailing slash). The invitation link redirects to `/reset-password`.

In Supabase **Authentication → URL Configuration**, set the Site URL to the deployed frontend URL and add the deployed frontend URL plus `https://your-project.vercel.app/reset-password` to the allowed redirect URLs. Add any preview domains you intend to use. Configure Supabase Auth email delivery before sending invitations.

The initial administrator opens `/admin/setup` on the deployed frontend and requests the invitation. After that account has been created, only an authenticated Super Admin can invite additional accounts. Recipients set their own password through Supabase's invitation email; passwords are never entered or stored by the admin console.

For local development, set `FRONTEND_URL=http://localhost:5173`, `INITIAL_SUPER_ADMIN_EMAIL`, and the service-role key only in the backend's local environment. The backend accepts HTTP for localhost during development; deployed frontend origins must use HTTPS.

Run [`database/supabase-schema.sql`](../database/supabase-schema.sql) in the Supabase SQL Editor to apply the CMS write policies and `ngo-media` Storage bucket configuration. Admin image uploads accept JPEG, PNG, and WEBP files up to 5 MB.

## Deploy with Docker Compose

For deployments where you host both services yourself:

1. Copy `.env.example` to `.env` and set the required database, Supabase, JWT, mail, and payment values.
2. Build and run with Docker Compose: `docker-compose up --build -d`.
3. Verify Swagger UI at `http://localhost:8080/swagger-ui/index.html` and the frontend at `http://localhost:80`.
