# Local demonstration security review

Scope covers the FastAPI source, locked environments, integrity checks and loopback preview on the demo Mac. The application has no user authentication. No public deployment was authorized.

| Surface | Verification and residual risk |
|---|---|
| Request validation | The fixture suite exercises invalid identifiers, numerical bounds, unknown fields, fault parameters, missing predictions, paths and generic errors. The API permits up to 64 scenarios, with 36 in the default panel. |
| Request size | The previous size guard inspected Content-Length. The release also counts ASGI body bytes consumed by a route and rejects excess with 413. A regression test sends a body through the streaming client interface and checks the response and headers. |
| Compute | Scenario counts, history length and a cooperative per-sweep deadline limit individual jobs. There is no global CPU admission controller. A dispatched synchronous job can outlive the client request. High concurrency, prolonged overload and adversarial timing are outside verified use. |
| Browser and network | Services bind loopback. The preview proxies API calls on the same origin. CSP restricts scripts and connections to self, disallows objects, framing and form actions. Inline styles support the charts. The backend restricts CORS to its configured list. CORS does not authenticate local processes. |
| Artifacts | Frozen model binaries matched protocol SHA-256 values before the study loaded them. The runtime loader restricts model IDs and checks its adjacent metadata digest and sklearn version. Local model and metadata storage must remain trusted. A checksum stored beside a binary cannot authenticate a replacement of both. |
| Missingness | Nonfinite API predictions map to null, and the frontend percentage formatter displays Unavailable. The confidence and selective coverage displays explicitly identify missing denominators. |
| Dependency checks | npm audit reported zero advisories for the 124 dependencies counted in its report. The OSV batch query found no listed advisories for the 38 installed Python packages queried. Both statements describe the queried snapshots only. |
| Privacy | The public comparison includes aggregate counts and curves. The local historical replay is restricted to the prepared calibration sample. Private inputs, checkpoints and model binaries are excluded from the submission allowlist. |

Equilibrium now reserves the run in a local SQLite transaction before observation reads. A process lock prevents concurrent scoring. Resume requires the original fingerprint. A completed or scientifically halted run refuses further access. Browser outage testing uses a temporary intercepted response in the test browser without taking the backend offline.

Final release checks passed 120 backend tests (eight warnings), Ruff, mypy over 37 source files, TypeScript, lint and the Vite production build. The warnings came from the HTTP test client deprecation, bounded logistic fixture fits and one-class metric fixtures. Chrome exercised all workspaces, mobile dark mode, light mode, the new figure selector, a simulated Evidence 503 and recovery, and Judge pause/resume. Two simultaneous ordinary API reads returned the expected results. Following the authorized restart the frontend proxy returned the frozen model ID and the exact synthetic 36-scenario range. Safari and sustained concurrency remain unverified.
