# Testing Strategy

## Tools
- Jest 30
- Supertest
- Separate test database (never production database)

## Developer 1 test coverage
- Admin login success and invalid credentials.
- Password never returned in API responses.
- Inactive admin cannot authenticate.
- Protected endpoint rejects missing/invalid/expired token.
- Logout/token revocation behaviour.
- Client creation and validation.
- Duplicate slug/publicId collision handling.
- Logo MIME/size/extension validation and cleanup.
- Client update and activation/deactivation.
- QR redirect for active, unknown, and inactive clients.
- Public client profile does not leak internal fields.

## Developer 2 test coverage
- Valid and invalid JSON shapes.
- Duplicate category rejection.
- Empty review text rejection.
- Invalid status rejection.
- Duplicate review text policy.
- JSON upload is memory-only.
- Import respects ON/OFF status.
- Category listing derived from review documents.
- Maximum 10 ON reviews returned.
- OFF reviews never returned.
- Atomic consumption succeeds once.
- Concurrent requests: exactly one success.
- Reset changes only OFF to ON.
- Reset does not touch other client collections.
- Replacement validates first and does not leave partial data on failure.

## Shared integration tests
- Add client + import reviews.
- Public slug resolves correct client review collection.
- Cross-client isolation.
- Inactive client public access blocked.
- QR publicId redirects to current slug.
- Review claim returns correct text and consumes only that business's review.

## ESM note
The package test script uses `NODE_OPTIONS=--experimental-vm-modules` for Jest ESM support. Verify against the installed Node/Jest versions. If Jest ESM becomes brittle, agree on a single alternative test runner before changing package dependencies.
