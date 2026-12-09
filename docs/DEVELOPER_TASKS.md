# Developer Task Register — Initial Breakdown

Claude must expand this into the full task backlog, assign unique IDs, acceptance criteria, and tests before coding.

## Developer 1 — Platform, Admin, Client and QR
- D1-001: Review project bootstrap and environment configuration.
- D1-002: MongoDB connection lifecycle.
- D1-003: Admin model and secure Super Admin seed script.
- D1-004: Login, JWT, logout/revocation, and auth middleware.
- D1-005: Client model and indexes.
- D1-006: Slug and publicId generation.
- D1-007: Logo upload and storage service.
- D1-008: Client create/list/detail/update/status APIs.
- D1-009: QR publicId resolution and redirect.
- D1-010: Public client profile resolver.
- D1-011: Mount routes and perform final integration (after contracts are agreed).

## Developer 2 — Review Management
- D2-001: Review document validation schema.
- D2-002: Dynamic collection repository/service using injected trusted collection context.
- D2-003: In-memory JSON parser and complete validation.
- D2-004: Initial review import operation.
- D2-005: Category listing and ON review listing (max 10).
- D2-006: Atomic global once-only review consumption.
- D2-007: OFF-to-ON reset operation.
- D2-008: Safe complete review replacement.
- D2-009: Review module tests using mock client fixtures.
- D2-010: Review module router factory and integration adapter.

## Independence requirement
Developer 2 must be able to run tests with a fake client resolver and test database without Developer 1's auth/client implementation. Developer 1 must test using a mocked review-import adapter. Both sides agree on adapter contracts first.

## Task record fields
Every task must include:
- Task ID
- Owner
- Goal and scope
- Exact files owned
- Dependencies (must be contract-level, not unfinished implementation dependencies)
- Inputs/outputs
- Acceptance criteria
- Positive and negative tests
- Status: NOT_STARTED / IN_PROGRESS / BLOCKED / REVIEW / DONE
- PR link and completion date
