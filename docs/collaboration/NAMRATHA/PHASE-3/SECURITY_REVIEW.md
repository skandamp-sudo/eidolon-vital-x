<!-- package NAMRATHA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Security review: VITAL-X

Reviewer: Namratha G R · Date: _fill in_ · Commit reviewed: _fill in SHA_

> Automated tests and audits reduce risk; they do not prove the system is secure.

## Dependency audit

| Tool | Command | Result (paste the real output summary) |
|---|---|---|
| npm | `cd frontend && npm audit` | |
| Python (OSV) | see `docs/collaboration/SECURITY_CHECKLIST.md` | |

## Control verification

| Control | Test name(s) | Result |
|---|---|---|
| Security headers and CSP | | |
| CORS allowlist | | |
| Read-only API | | |
| Request body cap | | |
| Generic errors | | |
| Path traversal | | |
| Model artifact loading | | |
| No patient data exposure | | |

## Findings

| # | Severity (low/medium/high) | Description | Reproduction | Status / issue link |
|---|---|---|---|---|
| | | | | |

## Residual risks

_List the known risks that remain (for example: no authentication; localhost only)._
