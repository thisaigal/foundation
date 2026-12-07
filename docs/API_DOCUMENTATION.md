# API Documentation (`/api/v1`)

## Public Endpoints
- `POST /api/v1/auth/login` — Authenticate and receive JWT token
- `GET /api/v1/programmes`, `GET /api/v1/programmes/{id}`
- `GET /api/v1/institutions`, `GET /api/v1/institutions/{id}`
- `GET /api/v1/campaigns`, `GET /api/v1/campaigns/{id}`
- `POST /api/v1/donations`, `GET /api/v1/donations/{id}`
- `POST /api/v1/payments/create`, `POST /api/v1/payments/verify`, `POST /api/v1/payments/webhook`
- `POST /api/v1/volunteers`, `POST /api/v1/partnerships`, `POST /api/v1/contact`, `POST /api/v1/newsletter/subscribe`
- `GET /api/v1/news`, `GET /api/v1/news/{slug}`, `GET /api/v1/gallery`, `GET /api/v1/impact`, `GET /api/v1/impact/stories`

## Protected Admin Endpoints (JWT Bearer Token Required)
- `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/reports`
- `POST / DELETE /api/v1/admin/programmes`
- `POST / DELETE /api/v1/admin/institutions`
- `POST / DELETE /api/v1/admin/campaigns`
- `GET /api/v1/admin/donations`
- `GET / PATCH / DELETE /api/v1/admin/volunteers`
- `GET /api/v1/admin/partnerships`, `GET /api/v1/admin/enquiries`, `GET /api/v1/admin/users`
- `POST / DELETE /api/v1/admin/news`, `POST / DELETE /api/v1/admin/gallery`
