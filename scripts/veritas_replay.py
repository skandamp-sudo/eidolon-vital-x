"""Independent aggregate replay into a temporary directory. Reads calibration only.

Run from the authorized research checkout. Each experiment uses a fresh process for peak RSS.
Timing is observational and excluded from numerical equivalence.
"""

import importlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from time import perf_counter

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = ROOT / "artifacts/veritas"
MODULES = (
    "band_baseline",
    "veritas_physical",
    "veritas_example",
    "veritas_alerts",
    "veritas_calibration",
)


def comparable(value):
    if isinstance(value, list):
        return [comparable(v) for v in value]
    if isinstance(value, dict):
        return {
            k: comparable(v)
            for k, v in value.items()
            if "elapsed" not in k and "_ms" not in k
        }
    return value


def worker(name, destination):
    import band_baseline

    band_baseline.OUT = destination
    start = perf_counter()
    module = importlib.import_module(name)
    module.run()
    result = {"seconds": perf_counter() - start, "peak_rss_bytes": None}
    if sys.platform in ("darwin", "linux"):
        import resource

        result["peak_rss_bytes"] = resource.getrusage(
            resource.RUSAGE_SELF
        ).ru_maxrss * (1 if sys.platform == "darwin" else 1024)
    print(json.dumps(result))


def replay():
    measured = {}
    with tempfile.TemporaryDirectory(prefix="veritas-aggregate-") as temp:
        dest = Path(temp)
        shutil.copyfile(
            PUBLISHED / "RESEARCH-PROTOCOL.md", dest / "RESEARCH-PROTOCOL.md"
        )
        env = dict(
            os.environ,
            OMP_NUM_THREADS="1",
            OPENBLAS_NUM_THREADS="1",
            MKL_NUM_THREADS="1",
        )
        for name in MODULES:
            proc = subprocess.run(
                [sys.executable, __file__, name, str(dest)],
                env=env,
                capture_output=True,
                text=True,
                check=True,
            )
            measured[name] = json.loads(proc.stdout)
        verified = []
        for path in sorted(dest.glob("*.json")):
            expected = json.loads((PUBLISHED / path.name).read_text())
            actual = json.loads(path.read_text())
            if comparable(actual) != comparable(expected):
                raise ValueError(f"Reproduced scientific discrepancy: {path.name}")
            verified.append(path.name)
        if len(verified) != 6:
            raise ValueError("incomplete replay artifacts")
        if (dest / "BASELINE-COMPARISON.csv").read_text() != (
            PUBLISHED / "BASELINE-COMPARISON.csv"
        ).read_text():
            raise ValueError("policy CSV differs")
    print(
        json.dumps(
            {"verified": verified + ["BASELINE-COMPARISON.csv"], "resources": measured},
            indent=2,
        )
    )


if __name__ == "__main__":
    if len(sys.argv) == 1:
        replay()
    elif len(sys.argv) == 3 and sys.argv[1] in MODULES:
        worker(sys.argv[1], Path(sys.argv[2]))
    else:
        raise SystemExit("invalid replay invocation")
