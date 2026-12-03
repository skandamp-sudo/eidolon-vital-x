<!-- package KAVANA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Kavana · Official Phase 3 · Accessibility and responsive pass

**Goal:** make your components and the main screen usable by keyboard and screen-reader users and on small screens, and document what you checked.

## Destinations

| File | Repository path |
|---|---|
| `ACCESSIBILITY.md` (template in this package) | `docs/qa/ACCESSIBILITY.md` |
| Fixes to your own components | `frontend/src/components/risk/**`, `frontend/src/components/integrity/**` |

For issues in files you don't own (for example `App.tsx`), **write them in `ACCESSIBILITY.md`** and the owner fixes them.

## Checks to perform and record

1. **Keyboard:** every interactive element is reachable with Tab, in a sensible order, with a visible focus outline.
2. **Screen reader** (VoiceOver: Cmd+F5 on Mac; NVDA on Windows): `RiskStatus` announces its full meaning; the timeline's text alternative is reachable.
3. **Contrast:** text vs background at least 4.5:1 (WCAG AA). Check with the browser DevTools contrast picker.
4. **Colour independence:** every state is understandable in greyscale (DevTools → Rendering → Emulate vision deficiencies).
5. **Small screens:** at 375 px width (DevTools device toolbar) nothing overflows the page; the timeline scrolls inside itself.
6. **Zoom:** at 200% browser zoom, text is still readable without overlapping.

## Acceptance criteria

- [ ] All 6 checks recorded in `ACCESSIBILITY.md` with pass/fail and notes
- [ ] Every failure in your own components fixed; others listed for their owners
- [ ] `npm run build` and `npm run lint` pass

## Commit

- Branch: `kavana/phase3-accessibility`
- Commit messages: `fix(ui): improve accessibility of risk and integrity components` and `docs(qa): add accessibility review`
