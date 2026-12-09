# Integration Checklist

## Before coding
- [ ] Approve final database schemas and indexes.
- [ ] Approve JSON schema and size/count limits.
- [ ] Approve all API request/response/error contracts.
- [ ] Approve review repository interface.
- [ ] Approve client resolver interface.
- [ ] Approve review import adapter interface.
- [ ] Confirm exact file ownership.
- [ ] Confirm test database strategy.

## Module readiness
- [ ] Developer 1 auth/client tests pass independently.
- [ ] Developer 2 review tests pass with mock client resolver.
- [ ] No developer edited files owned by the other.
- [ ] Both PRs reviewed.

## Integration
- [ ] Developer 1 injects active-client resolver into review router.
- [ ] Developer 1 injects review import service into client creation orchestration.
- [ ] Review routes mounted exactly once.
- [ ] Client registration and review import failure behaviour tested.
- [ ] Cross-client isolation tested.
- [ ] Reset and replace operate only on selected client's collection.
- [ ] QR redirect tested against current slug.

## Release readiness
- [ ] Full test suite passes.
- [ ] `.env` and secrets excluded from Git.
- [ ] README and API docs updated.
- [ ] Production storage decision documented.
- [ ] Deployment environment variables documented.
