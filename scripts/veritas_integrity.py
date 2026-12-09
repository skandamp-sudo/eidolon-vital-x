"""Re-hash the protected artifacts at a research phase boundary."""

import argparse
import hashlib
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "artifacts/veritas/ARTIFACT-INTEGRITY.json"


def checkpoint(label):
    records = json.loads(PATH.read_text())
    baseline = records["before_phase_0"]
    actual = {
        name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
        for name in baseline
    }
    if actual != baseline:
        raise ValueError(
            f"Protected artifact changed: {[p for p in baseline if actual[p] != baseline[p]]}"
        )
    signature = hashlib.sha256(json.dumps(actual, sort_keys=True).encode()).hexdigest()
    records.setdefault("verified_boundaries", {})[label] = {
        "sha256_of_sorted_json_map": signature,
        "files_verified": len(actual),
    }
    with NamedTemporaryFile("w", dir=PATH.parent, delete=False) as out:
        json.dump(records, out, indent=2)
        out.write("\n")
    os.replace(out.name, PATH)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("label")
    checkpoint(parser.parse_args().label)
