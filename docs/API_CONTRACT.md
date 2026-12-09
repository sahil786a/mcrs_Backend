# API Contract — Draft for Approval

All endpoints use JSON except multipart upload endpoints. Every response should use a consistent envelope:

Success:
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {}
}
```

Failure:
```json
{
  "success": false,
  "message": "Human-readable error",
  "errors": []
}
```

## Admin authentication
- `POST /api/auth/login` — validate credentials and issue JWT.
- `POST /api/auth/logout` — invalidate token according to approved strategy.
- `GET /api/auth/me` — return current authenticated admin.

## Clients (protected)
- `POST /api/clients` — create client and import JSON as part of registration workflow. Multipart fields and orchestration contract must be finalized.
- `GET /api/clients` — list clients.
- `GET /api/clients/:id` — client detail.
- `PUT /api/clients/:id` — update editable client fields/logo.
- `PATCH /api/clients/:id/status` — activate/deactivate.

## Public
- `GET /api/public/:slug` — active business public profile.
- `GET /api/public/:slug/categories` — categories with available ON counts if approved.
- `GET /api/public/:slug/categories/:category/reviews` — maximum 10 ON reviews.
- `POST /api/public/:slug/reviews/:reviewId/copy` — atomically consume an ON review and return its text.

## Admin review management (protected)
- `PATCH /api/clients/:id/reviews/reset` — OFF to ON only.
- `PUT /api/clients/:id/reviews` — validate and replace the selected client's entire review pool.

## QR
- `GET /q/:publicId` — resolve active client and redirect to current public slug.

## Contract rules
- Never accept `reviewCollection` from the client request.
- Never accept arbitrary redirect destinations.
- Public endpoints never return OFF review text.
- Review consumption returns 409 if already OFF or concurrently consumed.
- Public and admin client resolution must use a validated client record.
- Developer 2's review router/service must receive client-resolution dependencies through injection; it must not import or edit the Client model directly.
- Exact request schemas, multipart field names, status codes, and error codes must be approved before coding.
