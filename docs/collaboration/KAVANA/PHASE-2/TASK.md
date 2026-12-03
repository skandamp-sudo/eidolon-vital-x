<!-- package KAVANA revision r5, source commit 579c6afbdae756242536b7c2be382ff9fb05bb08 -->
# Kavana · Official Phase 2 · Sensor-integrity timeline

**Goal:** a component that shows VITAL GUARD's integrity flags on an hourly timeline, so a clinician can see *which measurement* looked questionable *when*. It must clearly separate **observed** findings (from the real record) from **simulated** faults (from VITAL LAB experiments).

## Destination

| Starter file | Repository path |
|---|---|
| `IntegrityTimeline.tsx` | `frontend/src/components/integrity/IntegrityTimeline.tsx` |

## Interface (`frontend/src/api/types.ts`, already in the repo)

```ts
type IntegrityKind = 'missing' | 'stale' | 'frozen' | 'implausible' | 'suspicious_change' | 'drift'
type FlagOrigin = 'observed' | 'simulated'
type IntegrityFlag = { measurement: string; hour: number; kind: IntegrityKind; detail: string; origin: FlagOrigin }

type IntegrityTimelineProps = { flags: IntegrityFlag[]; hours: number }
```

## What it must show

- **Grid:** one row per measurement that has at least one flag, one column per hour (1 … `hours`). A flagged cell shows a short symbol per kind (for example M = missing, S = stale, F = frozen, I = implausible, Δ = abrupt change, D = drift) plus colour.
- **Origin:** `simulated` cells have a dashed outline and the word "simulated" in their tooltip. `observed` cells are solid.
- **Legend** explaining every symbol and the observed/simulated difference.
- **Wording:** flags mean "verify this measurement", never "sensor broken". Use the heading "Measurement integrity: patterns to verify".
- **Tooltip** (`title` attribute) per cell: `detail`, the hour and the origin.
- **Text alternative:** below the grid, a `<details>` list of all flags as plain text.
- `flags = []` shows "No integrity findings for the tested checks." (not "all sensors OK").
- Hours wider than the screen scroll horizontally inside the component.

## Acceptance criteria

- [ ] Works with 0 flags, 1 flag, and around 300 flags over 72 hours
- [ ] Observed and simulated are distinguishable without colour
- [ ] No wording claims a sensor is defective or that everything is fine
- [ ] `npm run build` and `npm run lint` pass; the pull request contains only your file

## Verify

Same commands as Phase 1. Test it by temporarily rendering it with a hand-written `flags` array in `App.tsx`, then remove that before committing.

## Commit

- Branch: `kavana/phase2-integrity-timeline`
- Commit message: `feat(ui): add IntegrityTimeline for observed and simulated flags`

## Integration

The team lead places it in the Guard workspace (`frontend/src/workspaces/guard/GuardWorkspace.tsx`, marked *Integration slot*) and feeds it the timeline's flags, and later the Lab's simulated flags. You do not edit those files. Use the existing tokens for colour: `flag-missing`, `flag-stale` classes or `bg-amber-wash` / `text-amber-ink`; no new colours.

The current Guard heatmap selects both a measurement and an hour, feeding Signal comparison and its event controls. Your starter accepts only flags and an hour count. The lead can present the completed component alongside the existing linked inspector. Replacing that inspector would require a separately reviewed selection contract. Keep the assigned props intact.
