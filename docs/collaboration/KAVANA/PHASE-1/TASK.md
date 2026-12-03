<!-- package KAVANA revision r5, source commit 579c6afbdae756242536b7c2be382ff9fb05bb08 -->
# Kavana · Official Phase 1 · Risk status component

**Goal:** a small React component that shows a patient's sepsis risk honestly. The most important rule: a **missing** risk or an **unstable** risk must never look reassuring.

## Destination in the repository

| Starter file in this package | Put it at (repository path) |
|---|---|
| `RiskStatus.tsx` | `frontend/src/components/risk/RiskStatus.tsx` |

You edit the existing tracked file at this destination. Do not edit any other file in your pull request.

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

- Show percentages with two decimals below 10% and one decimal above (0.0166 → "1.66%", 0.1234 → "12.3%"). The real alert threshold is about 1.66%, so one decimal would hide meaningful differences.
- Colours: use the design tokens already in `frontend/src/index.css` as Tailwind classes: `text-alert` / `bg-alert-wash` (elevated), `text-amber-ink` / `bg-amber-wash` (unavailable, unstable), `text-ink-muted` / `bg-sunken` (below threshold). Do not add new colours; tokens also give you dark mode for free.
- Never rely on colour alone: the text must carry the meaning.
- Wrap the component in an element with `role="status"` and a descriptive `aria-label`.
- Include the small line "Research prototype, not for clinical use."

## Steps

1. Open your existing tracked `frontend/src/components/risk/RiskStatus.tsx` on the new branch. The ZIP contains the original, deliberately incomplete reference starter.
2. Complete every `TODO` in the file.
3. To see it, **temporarily** add `<RiskStatus risk={0.03} threshold={0.0166} />` near the top of `frontend/src/workspaces/overview/OverviewWorkspace.tsx`, try all 5 cases in the checklist below, then **remove that change before committing**.

## Acceptance criteria

- [ ] All 5 cases look right with `threshold=0.0166`: `risk=null`, `risk=0.03`, `risk=0.005`, `risk=0.005` with `verdict='verification_recommended'`, and `risk=0.03` with `verdict='risk_unavailable'`
- [ ] Readable in both themes (toggle with the moon/sun button at the top right)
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

- Branch: `kavana/phase1-risk-display`
- Commit message: `feat(ui): complete accessible risk status display`

## Integration (team lead does this after your pull request merges)

The team lead places `<RiskStatus>` in the Monitor workspace's "Assessment at hour N" panel (`frontend/src/workspaces/monitor/MonitorWorkspace.tsx`, marked *Integration slot*) with live values. You do not need to wire the API, and you do not edit that file.

The selected-hour assessment remains below the interactive Patient signal atlas. Keep channel selection, replay and atlas controls under the team lead’s ownership. Exercise the existing alert, amber and neutral tokens in the porcelain and obsidian themes; verify visible text for missing, elevated and unstable states.
