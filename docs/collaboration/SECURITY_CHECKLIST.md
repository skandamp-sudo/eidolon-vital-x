# Security checklist

These are progressive measures for a localhost research prototype. **Passing this checklist and the automated tests does not prove the system is secure.**

## Implemented (Phase 0B)

| Control | Where | Verified by |
|---|---|---|
| Services bind to 127.0.0.1 only | `README.md` run commands, `vite.config.ts` (`host: '127.0.0.1'`) | Manual |
| CORS allowlist, no wildcard, no credentials | `vitalx/api/security.py` | `test_cors_allows_only_listed_origin` |
| Minimal methods: GET for data routes; POST only on predict/stability with strict schemas | Routers | `test_write_methods_rejected` |
| Request body cap (64 KiB) | `security.py` | `test_oversized_body_rejected` |
| No stack traces in responses | Generic 500 handler | `test_internal_error_hides_details` |
| Security headers and CSP on API responses | `security.py` | `test_security_headers_present` |
| Same CSP on the built frontend | `vite.config.ts` `preview.headers` | Built app loaded with no CSP violations or console errors |
| No path traversal or file serving | No file-serving routes; downloads only accept `p\d{6}.psv` keys | `test_unknown_path_and_traversal_are_404`; `acquire.KEY_PATTERN` |
| No patient records from the API | Summary holds aggregates only | `test_pipeline_then_api` checks for absent patient IDs |
| No uploads | No upload endpoints exist | Code review |
| Secrets, data, models out of Git | `.gitignore` | Pre-commit scan (below) |
| Dependency audit | `npm audit`; OSV query of `uv.lock` | 0 known advisories at the Phase 0B checkpoint |

## Required as features arrive

- [ ] Endpoints that take input: Pydantic models with `extra="forbid"`, bounded `conint` / `confloat`, `allow_inf_nan=False`
- [ ] Fault injection (LAB): enumerated fault kinds, bounded severity, maximum scenarios per request, maximum history length
- [ ] Workload limits: a time budget per request; reject batch sizes over a set limit
- [ ] SQLite (if used): parameterized queries only (`?` placeholders), never string formatting
- [ ] Patient replay (MONITOR): served by internal index only; never by file path; never bulk export
- [ ] Disable `/docs` and `/openapi.json` in any shared deployment

## Before every push

```bash
git rev-parse --show-toplevel
```

The command above must print the project folder.

```bash
git fetch origin && git status
```

Pull and preserve teammates' work first.

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

```bash
cd frontend && npm run build && npm run lint && npm audit
```

```bash
git diff --cached --name-only | grep -E '\.psv$|data/|\.env|\.npz$|\.pkl$|\.joblib$' && echo "STOP: data or secrets staged"
```

```bash
git diff --cached -U0 | grep -inE 'ghp_|github_pat_|AKIA[0-9A-Z]{16}|BEGIN .*PRIVATE KEY|password *[:=]' && echo "STOP: possible secret"
```

Push normally (`git push`), never with `--force`, then confirm the commit is visible on GitHub.

## Outstanding risks

- `main` has no branch protection; force-pushes and deletions are technically possible. Enabling protection is the operator's decision.
- The dev server sends no CSP (Vite's hot reload needs an inline script). Only `vite preview` or a production host enforces it.
- No authentication: the API is safe only on localhost. Do not expose it on a network.
- The S3 listing is parsed with stdlib ElementTree, which is safe against external entities; the source is AWS over HTTPS.
