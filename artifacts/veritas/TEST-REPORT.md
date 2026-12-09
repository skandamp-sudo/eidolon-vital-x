# Verification record

| Check | Executed result |
|---|---|
| Unmodified baseline backend | 149 passed, 6 warnings in 28.68 s |
| Research backend including archived aggregate schema, science and access controls | 164 passed, 6 warnings in 36.32 s on macOS x86_64 |
| Static checks | Ruff clean. mypy found no issues in 49 source files under repository configuration. It explicitly skips bodies of untyped functions by default. |
| Frontend | Local TypeScript and Vite build passed, oxlint passed, Node relay test 1 passed |
| Chrome component and integration flows | Synthetic HGB flip, physical panel with 34 results, versioned GUARD, loaded Evidence, three rendered figures and screenshots passed. The first browser run found an ambiguous experiment selector. An explicit accessible name fixed it and the repeat passed. |
| Fresh local clone | Clean locked setup and local TypeScript build passed on macOS 26.7.3 x86_64 with Python 3.12.14 and Node 24.22.1. The baseline synthetic integration smoke reproduced 36 faults, 3.707% → 1.113%, Studio and Evidence. |
| Frozen numerical parity | Every calibration hour compared between grouped and single-patient feature construction. Both previously published development comparisons reproduced apart from timing. |
| Temporal and missing data | Hypothesis exercised 24 deterministic examples on generated histories, including future substitutions, missing values, frozen features and experimental trends. A generated Studio import reached the real model through the CORE handler with a changed future. No difference at the assessed hour. Finite fixtures cannot prove complete leakage absence. |
| Boundaries | Discontinuous/non-monotone, multiple/narrow/absent crossings, both directions, equal threshold, missing channel, bounded budget and deadline. Locked capacity returns HTTP 429. Local route/remote origin and unavailable edition tested. |

Five warnings concerned logistic solver convergence on small synthetic training fixtures. One concerned the Starlette test-client transport. The frozen HGB was never refitted. Physical devices, prospective outcomes and hospital deployment were outside these tests. The Actions workflow runs Windows, Linux and macOS; see the pull request checks for current remote results. No CI job reads private clinical observations.
