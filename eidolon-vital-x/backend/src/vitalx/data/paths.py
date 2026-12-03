"""Filesystem locations. Override the data root with the VITALX_DATA_DIR environment variable."""

from __future__ import annotations

import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[4]


def data_dir() -> Path:
    return Path(os.environ.get("VITALX_DATA_DIR", REPO_ROOT / "data"))


def raw_dir() -> Path:
    return data_dir() / "raw"


def processed_dir() -> Path:
    return data_dir() / "processed"


def summary_path() -> Path:
    return processed_dir() / "dataset_summary.json"


def split_manifest_path() -> Path:
    return processed_dir() / "split_manifest.csv"


def issues_path() -> Path:
    return processed_dir() / "ingestion_issues.csv"


def cohort_path() -> Path:
    return processed_dir() / "cohort.npz"
