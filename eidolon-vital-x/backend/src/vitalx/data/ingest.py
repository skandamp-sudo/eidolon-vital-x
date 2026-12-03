"""Parse and validate PhysioNet 2019 .psv records into a single cohort array.

Nothing is dropped silently. Every problem becomes an Issue:
  * severity "error": the record cannot be used as-is (bad header, unparseable or
    non-chronological rows, invalid labels). The patient is excluded from the cohort and
    listed in ingestion_issues.csv.
  * severity "warning": the record is kept unchanged (time gaps, labels that revert to 0,
    unusual categorical codes). Physiologically unusual values are never altered here;
    VITAL GUARD analyses them later.
Missing measurements stay NaN.
"""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS, HOSPITAL_SETS, LABEL, TIME_COLUMN, patient_id

N_COLS = len(EXPECTED_COLUMNS)
COL = {c: i for i, c in enumerate(EXPECTED_COLUMNS)}


@dataclass(frozen=True)
class Issue:
    patient_id: str
    severity: str  # "error" | "warning"
    kind: str
    detail: str
    row: int | None = None  # 1-based data row, if row-specific


@dataclass
class Record:
    patient_id: str
    hospital: str
    values: np.ndarray | None  # (hours, 41) float64, or None if unreadable
    issues: list[Issue]

    @property
    def usable(self) -> bool:
        return self.values is not None and not any(i.severity == "error" for i in self.issues)


def _parse_float(cell: str) -> float | None:
    try:
        return float(cell)
    except ValueError:
        return None


def parse_psv_text(text: str, pid: str, hospital: str = "?") -> Record:
    issues: list[Issue] = []
    lines = text.splitlines()
    if not lines:
        return Record(pid, hospital, None, [Issue(pid, "error", "empty_file", "file has no content")])

    header = tuple(h.strip() for h in lines[0].split("|"))
    if header != EXPECTED_COLUMNS:
        missing = [c for c in EXPECTED_COLUMNS if c not in header]
        extra = [c for c in header if c not in EXPECTED_COLUMNS]
        detail = f"missing={missing} extra={extra}" if (missing or extra) else "column order differs"
        return Record(pid, hospital, None, [Issue(pid, "error", "header_mismatch", detail)])

    rows: list[list[str]] = []
    for i, line in enumerate(lines[1:], start=1):
        fields = line.split("|")
        if len(fields) != N_COLS:
            issues.append(Issue(pid, "error", "field_count",
                                f"expected {N_COLS} fields, found {len(fields)}", i))
            continue
        rows.append(fields)
    if not rows:
        issues.append(Issue(pid, "error", "no_rows", "no parseable data rows"))
        return Record(pid, hospital, None, issues)

    try:
        values = np.array(rows, dtype=np.float64)
    except ValueError:
        values = np.empty((len(rows), N_COLS), dtype=np.float64)
        for r, fields in enumerate(rows):
            for c, cell in enumerate(fields):
                v = _parse_float(cell)
                if v is None:
                    issues.append(Issue(pid, "error", "non_numeric",
                                        f"{EXPECTED_COLUMNS[c]}={cell!r}", r + 1))
                    v = np.nan
                values[r, c] = v

    inf_rows, inf_cols = np.nonzero(np.isinf(values))
    for ir, ic in zip(inf_rows.tolist(), inf_cols.tolist(), strict=True):
        issues.append(Issue(pid, "error", "non_finite",
                            f"{EXPECTED_COLUMNS[ic]}={values[ir, ic]}", ir + 1))

    issues.extend(_validate_rows(pid, values))
    return Record(pid, hospital, values, issues)


def _validate_rows(pid: str, values: np.ndarray) -> list[Issue]:
    issues: list[Issue] = []
    t = values[:, COL[TIME_COLUMN]]
    y = values[:, COL[LABEL]]

    if np.isnan(t).any():
        issues.append(Issue(pid, "error", "missing_time", f"{int(np.isnan(t).sum())} rows lack ICULOS"))
    else:
        d = np.diff(t)
        if (d <= 0).any():
            r = int(np.argmax(d <= 0)) + 2
            issues.append(Issue(pid, "error", "non_chronological",
                                "ICULOS not strictly increasing", r))
        elif (d > 1).any():
            issues.append(Issue(pid, "warning", "time_gap",
                                f"{int((d > 1).sum())} gaps, largest {float(d.max()):g} h"))

    bad_label = ~np.isin(y, (0.0, 1.0))
    if bad_label.any():
        issues.append(Issue(pid, "error", "invalid_label",
                            f"{int(bad_label.sum())} rows with SepsisLabel not in {{0,1}}",
                            int(np.argmax(bad_label)) + 1))
    elif (np.diff(y) < 0).any():
        issues.append(Issue(pid, "warning", "label_reverts", "SepsisLabel returns from 1 to 0"))

    for col in ("Gender", "Unit1", "Unit2"):
        v = values[:, COL[col]]
        odd = ~np.isnan(v) & ~np.isin(v, (0.0, 1.0))
        if odd.any():
            issues.append(Issue(pid, "warning", "unexpected_code",
                                f"{col} has values outside {{0,1}}"))
    return issues


def parse_psv_file(path: Path, hospital: str) -> Record:
    pid = patient_id(hospital, path.stem)
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as exc:
        return Record(pid, hospital, None, [Issue(pid, "error", "unreadable", str(exc))])
    return parse_psv_text(text, pid, hospital)


def iter_records(raw: Path) -> Iterator[Record]:
    """Yield records in a deterministic order: hospital A then B, files sorted by name."""
    for hospital, set_dir in sorted(HOSPITAL_SETS.items()):
        for path in sorted((raw / set_dir).glob("*.psv")):
            yield parse_psv_file(path, hospital)


@dataclass
class Cohort:
    values: np.ndarray  # (total_hours, 41)
    patient_ids: np.ndarray  # (n_patients,) str
    hospitals: np.ndarray  # (n_patients,) str
    offsets: np.ndarray  # (n_patients + 1,) row offsets into values

    @property
    def lengths(self) -> np.ndarray:
        return np.diff(self.offsets)

    def patient_rows(self, i: int) -> np.ndarray:
        return self.values[self.offsets[i]:self.offsets[i + 1]]

    def row_hospital(self) -> np.ndarray:
        return np.repeat(self.hospitals, self.lengths)

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(path, values=self.values, patient_ids=self.patient_ids,
                            hospitals=self.hospitals, offsets=self.offsets,
                            columns=np.array(EXPECTED_COLUMNS))

    @classmethod
    def load(cls, path: Path) -> Cohort:
        with np.load(path, allow_pickle=False) as z:
            if tuple(z["columns"]) != EXPECTED_COLUMNS:
                raise ValueError("cohort file columns do not match schema")
            return cls(z["values"], z["patient_ids"], z["hospitals"], z["offsets"])


def build_cohort(records: Iterator[Record]) -> tuple[Cohort, list[Issue], dict[str, int]]:
    """Concatenate usable records. Returns cohort, all issues, and files seen per hospital."""
    arrays: list[np.ndarray] = []
    pids: list[str] = []
    hosp: list[str] = []
    issues: list[Issue] = []
    seen: dict[str, int] = {}
    for rec in records:
        seen[rec.hospital] = seen.get(rec.hospital, 0) + 1
        issues.extend(rec.issues)
        if rec.usable:
            assert rec.values is not None
            arrays.append(rec.values)
            pids.append(rec.patient_id)
            hosp.append(rec.hospital)
    if len(set(pids)) != len(pids):
        raise ValueError("duplicate patient identifiers")
    offsets = np.zeros(len(arrays) + 1, dtype=np.int64)
    if arrays:
        offsets[1:] = np.cumsum([a.shape[0] for a in arrays])
    values = np.concatenate(arrays) if arrays else np.empty((0, N_COLS))
    return Cohort(values, np.array(pids), np.array(hosp), offsets), issues, seen
