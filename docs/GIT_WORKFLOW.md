# Git Workflow for Two Developers

## Branches
- `main`
- `feature/admin-client-management` — Developer 1
- `feature/review-management` — Developer 2

## Rules
1. Never commit directly to `main`.
2. Each developer works only on their owned files.
3. Shared contracts are approved before parallel implementation.
4. Do not independently modify `package.json`, `package-lock.json`, app bootstrap, or shared middleware.
5. Keep commits small and focused.
6. Open a Pull Request for each completed task or coherent task group.
7. Run module tests before requesting review.
8. Rebase/merge latest main only after checking for shared-file changes.
9. One designated integrator merges PRs after review.
10. Do not force-push shared branches.

## Initial commands
```bash
git checkout main
git pull origin main
git checkout -b feature/admin-client-management
```

Developer 2:
```bash
git checkout main
git pull origin main
git checkout -b feature/review-management
```

## PR checklist
- Task ID in PR title.
- Exact owned files listed.
- Tests and results included.
- No `.env`, credentials, uploads, or node_modules.
- No unrelated formatting or generated files.
- Contract changes explicitly called out.
