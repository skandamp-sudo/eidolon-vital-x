"""Synthetic fixtures for tests only. They are generated, never derived from real patient data."""

from __future__ import annotations

import os

# Tiny fixtures: one OpenMP thread avoids heavy thread-pool overhead in HistGradientBoosting.
os.environ.setdefault("OMP_NUM_THREADS", "1")

from pathlib import Path

import numpy as np
import pytest

from vitalx.data.schema import EXPECTED_COLUMNS, HOSPITAL_SETS

HEADER = "|".join(EXPECTED_COLUMNS)


def synthetic_rows(hours: int, onset: int | None = None, seed: int = 0) -> list[str]:
    """Hourly rows with ~half the cells missing; SepsisLabel=1 from hour `onset` if given."""
    rng = np.random.default_rng(seed)
    lines = []
    for t in range(1, hours + 1):
        cells = []
        for col in EXPECTED_COLUMNS:
            if col == "ICULOS":
                cells.append(str(t))
            elif col == "SepsisLabel":
                cells.append("1" if onset is not None and t >= onset else "0")
            elif col in ("Gender", "Unit1", "Unit2"):
                cells.append(str(int(rng.integers(0, 2))))
            elif col == "Age":
                cells.append("60.5")
            elif col == "HospAdmTime":
                cells.append("-12.3")
            else:
                cells.append("NaN" if rng.random() < 0.5 else f"{rng.normal(80, 10):.2f}")
        lines.append("|".join(cells))
    return lines


def write_psv(path: Path, lines: list[str], header: str = HEADER) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join([header, *lines]) + "\n")


def _write_synthetic_raw(raw: Path) -> Path:
    """60 synthetic patients per hospital set, ~1 in 5 septic. Deterministic seeds
    (not hash(), which Python randomizes per process for strings)."""
    for h, set_dir in HOSPITAL_SETS.items():
        for i in range(60):
            onset = 5 + i % 7 if i % 5 == 0 else None
            write_psv(raw / set_dir / f"p{i:06d}.psv",
                      synthetic_rows(10 + i % 13, onset, seed=ord(h) * 1000 + i))
    return raw


@pytest.fixture
def synthetic_raw(tmp_path: Path) -> Path:
    return _write_synthetic_raw(tmp_path / "raw")


@pytest.fixture(scope="module")
def synthetic_raw_module(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return _write_synthetic_raw(tmp_path_factory.mktemp("synthetic") / "raw")
