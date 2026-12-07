# Deployment Guide

1. Copy `.env.example` to `.env` and set strong `JWT_SECRET`, `MYSQL_PASSWORD`, `MAIL_*`, and `PAYMENT_WEBHOOK_SECRET`.
2. Build and run with Docker Compose: `docker-compose up --build -d`.
3. Verify Swagger UI at `http://localhost:8080/swagger-ui/index.html` and Frontend at `http://localhost:80`.
