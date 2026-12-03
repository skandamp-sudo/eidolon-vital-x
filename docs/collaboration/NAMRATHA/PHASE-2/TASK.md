<!-- package NAMRATHA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Namratha · Official Phase 2 · Sensor-failure simulation tests

**Goal:** independent tests proving that VITAL LAB's simulated sensor faults are **deterministic, bounded, and never alter the original record**, and that VITAL GUARD labels real findings as `observed`.

## Destination

| Starter file | Repository path |
|---|---|
| `test_fault_simulation.py` | `backend/tests/qa/test_fault_simulation.py` |

## Interfaces you test (already in the repo)

`vitalx.lab.faults`:

- `apply_fault(history, scenario) -> np.ndarray` returns a perturbed copy.
- `PARAM_BOUNDS` maps each fault kind to its required params and their (min, max).
- `MAX_HISTORY_HOURS = 400`.
- `SIMULATABLE` is the set of measurements that can be faulted (the vitals and labs, not `ICULOS`, demographics or `SepsisLabel`).

`vitalx.contracts`:

- `FaultScenario(measurement, kind, params)`
- `FaultKind`: DROPOUT, STALE, SCALE, DRIFT, SPIKE

`vitalx.guard.engine`:

- `GuardEngine().assess(history) -> list[IntegrityFlag]`; every flag has `origin`.

A history is `np.ndarray` `(hours, 41)`, columns `vitalx.data.schema.EXPECTED_COLUMNS`, NaN = missing, ICULOS = 1, 2, 3 ….

## What to test (at least 12 tests)

1. Same input and scenario gives identical output twice (determinism).
2. The input array is unchanged after `apply_fault` (compare against a copy, `equal_nan=True`).
3. Only the target measurement's column changes; every other column is identical.
4. For each kind, a hand-checked example (for example, drift rate 2 from hour 3 → hour 10 is +14).
5. Every parameter at its min and max is accepted; just outside each bound is rejected (`ValueError`).
6. Missing params, extra params, NaN and inf are rejected.
7. `SepsisLabel`, `ICULOS`, `Age` and an unknown name are rejected as measurements.
8. A history longer than 400 hours is rejected.
9. A dropout over hours that are already NaN still leaves NaN, and no exception is raised.
10. `GuardEngine` on an unmodified history returns only `origin == "observed"` flags, and their `detail` text never says "defective", "broken" or "faulty sensor".

Tip: loop over `PARAM_BOUNDS` with `@pytest.mark.parametrize` to test every bound automatically.

## Acceptance criteria

- [ ] At least 12 meaningful tests; all pass, or each real failure has a filed issue
- [ ] Synthetic histories only; no real dataset needed
- [ ] The pull request contains only `backend/tests/qa/test_fault_simulation.py`

## Verify

```bash
cd backend && uv run pytest tests/qa -v && uv run ruff check tests
```

## Commit

- Branch: `namratha/phase2-fault-simulation-tests`
- Commit message: `test(qa): add sensor-failure simulation tests`
