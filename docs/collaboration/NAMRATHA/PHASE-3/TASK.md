<!-- package NAMRATHA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# Namratha · Official Phase 3 · Security and regression suite

**Goal:** a regression suite that locks in the security controls, plus a written security review. Your tests make sure later changes cannot silently remove a protection.

## Destinations

| Starter file | Repository path |
|---|---|
| `test_security_regression.py` | `backend/tests/qa/test_security_regression.py` |
| `SECURITY_REVIEW.md` (template) | `docs/qa/SECURITY_REVIEW.md` |

## Controls to lock in (see `docs/collaboration/SECURITY_CHECKLIST.md`)

| Control | How to test |
|---|---|
| Security headers and CSP on every response | Check `content-security-policy` contains `default-src 'self'` and `frame-ancestors 'none'`; `x-frame-options` is `DENY` |
| CORS allowlist | The `Origin: http://127.0.0.1:5173` request gets the header; `https://evil.example` does not; no `*` |
| Minimal methods | POST, PUT, DELETE and PATCH give 405 on `/api/health` and `/api/dataset/*`; PUT, DELETE and PATCH give 405 on `/api/core/predict` and `/api/lab/stability` |
| Body cap | 64 KiB + 1 byte gives 413 |
| No stack traces | Corrupt `dataset_summary.json` (write `{bad` into it) gives a 500 with exactly `{"detail": "internal server error"}` |
| No file access | `/api/dataset/../../etc/passwd`, URL-encoded `%2e%2e`, and `/data/raw/...` give 404 |
| Safe model loading | `vitalx.core.artifacts.load_model("../x")` raises `ValueError`; a tampered `model.joblib` is refused (use `VITALX_MODELS_DIR` pointed at `tmp_path`) |
| No patient IDs in the summary | The summary built from synthetic data contains no `A-p0` / `B-p0` strings |

## Security review document

Fill in `SECURITY_REVIEW.md`:

- the results of `npm audit` and of the OSV dependency check (commands in SECURITY_CHECKLIST.md)
- any finding, with its severity
- an explicit statement that **passing tests does not prove the system is secure**

## Acceptance criteria

- [ ] At least 12 regression tests covering every row of the table
- [ ] `SECURITY_REVIEW.md` completed with real command output (no invented results)
- [ ] The pull request contains only your two files

## Commit

- Branch: `namratha/phase3-security-regression`
- Commit messages: `test(qa): add security regression suite` and `docs(qa): add security review`
