# Security & Payment Test Cases

1. **JWT Protection**: Calling `GET /api/v1/admin/dashboard` without a Bearer token returns `401/403`.
2. **RBAC Enforcement**: `VOLUNTEER_MANAGER` cannot invoke `DELETE /api/v1/admin/programmes/{id}` (`403 Forbidden`).
3. **HMAC Payment Verification**: `POST /api/v1/payments/verify` rejects tampered signatures and duplicate `gatewayPaymentId` values.
4. **Validation**: `POST /api/v1/donations` with negative amount or invalid email returns `400 Bad Request` with field error details.
