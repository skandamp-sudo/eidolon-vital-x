"""Independent reproducibility check for VITAL-X data artifacts.

Starter for: experiments/check_reproducibility.py (Jeevan T G). Complete the TODOs yourself.
Run from backend/:  PYTHONPATH=src uv run python ../experiments/check_reproducibility.py
"""

from __future__ import annotations

import hashlib
import json
import sys

from vitalx.data import paths

EXPECTED = {
    "split_manifest_sha256": "f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017",
    "patients": 40336,
    "hourly_rows": 1552210,
    "sepsis_patients": 2932,
}


def sha256(path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    failures: list[str] = []
    summary = json.loads(paths.summary_path().read_text())
    # TODO 1: compare sha256(paths.split_manifest_path()) with EXPECTED["split_manifest_sha256"]
    # TODO 2: compare summary["overall"]["patients"], ["hourly_rows"], ["sepsis_patients"]
    # TODO 3: compare summary["splits"]["patient_overlap"] with 0
    # TODO 4: print one PASS/FAIL line per check
    _ = summary
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
