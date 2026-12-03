# UI track

**Owner:** _team assigns_ · **Owns:** `frontend/src/workspaces/**`, `frontend/src/components/**` · **Reads, does not edit:** `frontend/src/api/types.ts`

Stack: React 19, TypeScript, Tailwind 4, Vite. No new runtime dependencies without team agreement (each one is a supply-chain risk).

## Tasks

| # | Task | Done when |
|---|---|---|
| U1 | Workspace navigation shell: five tabs (MONITOR, GUARD, CORE, LAB, EVIDENCE) using local state, no router dependency | Tabs switch; the current tab is reflected in the URL hash; keyboard accessible |
| U2 | Dataset overview panel in EVIDENCE, from `GET /api/dataset/summary` | Shows patients, hours, sepsis prevalence, split counts and missingness per feature; handles the 503 "not ready" state |
| U3 | Missingness chart (40 features, per hospital) | Readable labels, colour-blind-safe palette, a text alternative |
| U4 | Shared states: loading, error, "data not prepared" | No blank screens; error text never shows stack traces |
| U5 | Risk display component (placeholder data) for MONITOR | `risk_unavailable` is shown as "Risk unavailable: verify", **never** as low or green |

## Requirements

- Type every response with `types.ts`. Never use `any`.
- No `dangerouslySetInnerHTML` and no inline `<script>`. The CSP blocks them.
- Fetch only same-origin `/api/...` paths.
- Every screen carries the research-prototype disclaimer.

## Starter template

Copy this into `frontend/src/workspaces/evidence/DatasetOverview.tsx` yourself; your commit is your contribution.

```tsx
import { useEffect, useState } from 'react'
import type { DatasetSummary } from '../../api/types'

export function DatasetOverview() {
  const [data, setData] = useState<DatasetSummary | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'not-ready' | 'error'>('loading')
  useEffect(() => {
    fetch('/api/dataset/summary')
      .then((r) => (r.status === 503 ? (setState('not-ready'), null) : r.ok ? r.json() : Promise.reject()))
      .then((d) => d && (setData(d), setState('ready')))
      .catch(() => setState('error'))
  }, [])
  // TODO(U2): render data.overall, data.splits.detail, data.overall.missingness
  return null
}
```

## Verify

```bash
cd frontend && npm run build && npm run lint
```

Run the backend (see the README) and the frontend, open http://127.0.0.1:5173, and check that the panel shows the real summary and that the not-ready state appears with `VITALX_DATA_DIR` pointed at an empty folder.
