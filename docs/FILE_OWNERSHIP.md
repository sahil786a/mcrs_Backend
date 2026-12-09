# File Ownership Matrix

## Developer 1 owns
- `src/config/env.js`
- `src/config/database.js`
- `src/models/admin.model.js`
- `src/models/client.model.js`
- `src/modules/auth/**`
- `src/modules/clients/**`
- `src/modules/qr/**`
- `src/middleware/auth.middleware.js`
- `src/middleware/upload.middleware.js`
- `src/utils/slug.js`
- `src/utils/public-id.js`
- `src/app.js`
- `src/server.js`
- `scripts/seed-admin.js`
- `tests/auth/**`
- `tests/clients/**`

## Developer 2 owns
- `src/modules/reviews/**`
- `src/utils/review-collection.js` (if approved)
- `tests/reviews/**`

## Coordinator/shared contract files
These are created/approved before parallel coding. After approval, changes require a PR and explicit coordination:
- `docs/**`
- `src/contracts/**` (if introduced)
- `package.json`
- `package-lock.json`
- `.env.example`
- shared error/response utilities

## Critical rule
Developer 2 must not edit the Client model, auth module, app.js, server.js, or client registration files. Developer 1 must not edit review business logic. Route integration is performed by Developer 1 using a router factory supplied by Developer 2, after both branches are ready.
