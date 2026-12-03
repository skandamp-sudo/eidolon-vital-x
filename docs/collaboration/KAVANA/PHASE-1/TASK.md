# Kavana · Official Phase 1 · Risk status component

**Goal:** a small React component that shows a patient's sepsis risk honestly. The most important rule: a **missing** risk or an **unstable** risk must never look reassuring.

## Destination in the repository

| Starter file in this package | Put it at (repository path) |
|---|---|
| `RiskStatus.tsx` | `frontend/src/components/risk/RiskStatus.tsx` |

You create this one file. Do not edit any other file in your pull request.

## Interface (already in the repo: `frontend/src/api/types.ts`)

```ts
type StabilityVerdict =
  | 'stable_under_tested_scenarios'
  | 'verification_recommended'
  | 'risk_unavailable'

type RiskStatusProps = {
  risk: number | null           // 0..1, or null when the model could not produce a risk
  threshold: number             // 0..1 alert threshold, chosen by the team lead
  verdict?: StabilityVerdict    // from the Risk Stability Engine, if it has run
}
```

## What it must show

| Situation | Text (exact wording is up to you, the meaning is not) | Style |
|---|---|---|
| `risk === null` or `verdict === 'risk_unavailable'` | "Risk unavailable: verify patient directly" | Amber. **Never green, never "low".** |
| `risk >= threshold` | "Elevated sepsis risk: clinical review recommended", plus the risk as a % | Red |
| `risk < threshold` | "Below alert threshold", plus the risk as a % | Neutral grey, **not** green, and never the word "safe" |
| `verdict === 'verification_recommended'` (with any risk) | Extra line: "Estimate unstable under tested sensor faults: verify measurements" | Amber outline |

- Show percentages with one decimal (0.1234 → "12.3%").
- Never rely on colour alone: the text must carry the meaning.
- Wrap the component in an element with `role="status"` and a descriptive `aria-label`.
- Include the small line "Research prototype, not for clinical use."

## Steps

1. Copy `RiskStatus.tsx` from this package into `frontend/src/components/risk/` (create the folders).
2. Complete every `TODO` in the file.
3. To see it, **temporarily** add `<RiskStatus risk={0.62} threshold={0.5} />` to `frontend/src/App.tsx`, try all 5 cases in the checklist below, then **remove that change before committing**.

## Acceptance criteria

- [ ] All 5 cases look right: `risk=null`, `risk=0.8`, `risk=0.2`, `risk=0.2` with `verdict='verification_recommended'`, and `risk=0.8` with `verdict='risk_unavailable'`
- [ ] No green colour and no "safe" or "low risk" wording anywhere
- [ ] `role="status"` and `aria-label` present; text is readable without colour
- [ ] `npm run build` and `npm run lint` pass
- [ ] The pull request contains only `frontend/src/components/risk/RiskStatus.tsx`

## Verify

```bash
cd frontend && npm install && npm run build && npm run lint
```

```bash
cd frontend && npm run dev
```

Open http://127.0.0.1:5173.

## Commit

- Branch: `kavana/phase1-risk-status`
- Commit message: `feat(ui): add RiskStatus component for risk and stability display`

## Integration (team lead does this after your pull request merges)

The team lead renders `<RiskStatus>` in VITAL MONITOR with live values from `POST /api/core/predict`. You do not need to wire the API.
