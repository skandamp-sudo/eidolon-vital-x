"""Joint run of the two frozen models. Public outputs contain aggregates only."""

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from equilibrium import (
    MODELS,
    PINS,
    ROOT,
    compare,
    digest,
    inputs,
    key,
    panel,
    read_stay,
)
from equilibrium_reference import verify
from vitalx.core.artifacts import load_model
from vitalx.core.features import patient_features
from vitalx.data.features import LABEL_IDX
from vitalx.evidence.cluster import summarize_clusters
from vitalx.evidence.reservation import checkpoint, reserve

PUBLIC = ROOT / "experiments/equilibrium"
PRIVATE = ROOT / "artifacts/equilibrium-holdout-v1"
MODEL_RESULTS = ROOT / "experiments/results"


def frozen_files():
    files = [
        *PINS,
        "experiments/equilibrium/development.json",
        "backend/uv.lock",
        "scripts/calibration_comparison.py",
        "backend/pyproject.toml",
    ]
    for path in [
        *(ROOT / "scripts").glob("equilibrium*.py"),
        *(ROOT / "backend/src/vitalx").rglob("*.py"),
        *(ROOT / "backend/tests").glob("test_equilibrium*.py"),
    ]:
        files.append(str(path.relative_to(ROOT)))
    return {f: digest(ROOT / f) for f in sorted(set(files))}


def publish(path, obj):
    data = (json.dumps(obj, indent=2, allow_nan=False) + "\n").encode()
    if path.exists():
        if path.read_bytes() != data:
            raise RuntimeError("conflicting published result")
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    try:
        os.link(f.name, path)
    finally:
        os.unlink(f.name)


def run(identity, reference, resume):
    freeze = PUBLIC / "freeze.json"
    if len(identity) != 64 or digest(freeze) != identity:
        raise ValueError("unrecognized release manifest")
    manifest = json.loads(freeze.read_text())
    if frozen_files() != manifest["sha256"]:
        raise ValueError("evaluation inputs or implementation changed")
    for path, checksum in PINS.items():
        if digest(ROOT / path) != checksum:
            raise ValueError("protocol or artifact hash mismatch")
    selected = json.loads((PUBLIC / "development.json").read_text())["selected"]
    if selected != manifest["selected"]:
        raise ValueError("frozen selection differs from development record")
    # The synthetic gate suite never receives any observation path.
    verify(reference)
    subprocess.run(
        [sys.executable, "-m", "pytest", "-q", "tests/test_equilibrium.py"],
        cwd=ROOT / "backend",
        check=True,
    )
    outputs = [MODEL_RESULTS / f"{name}.test.json" for name in MODELS]
    if not resume and any(p.exists() for p in [*outputs, PUBLIC / "heldout.json"]):
        raise PermissionError("a held-out report already exists")
    with reserve(PRIVATE, identity, resume) as db:
        patients, hashes = inputs("test")
        models = [load_model(name)[0] for name in MODELS]
        policies = [
            json.loads((ROOT / "models" / name / "policy.json").read_text())
            for name in MODELS
        ]
        records = {
            r: json.loads(data)
            for r, data in db.execute("SELECT ref,record FROM patients")
        }
        panel_counts = [0, 0]
        excluded = 0
        # Scan in prespecified hash order. Completed patients require no observation read.
        for ref in sorted(patients, key=key):
            if ref not in records:
                history = read_stay(ref, patients, hashes)
                y = history[:, LABEL_IDX].astype(int)
                x = patient_features(history)
                scores = np.stack([m.predict_features(x) for m in models])
                if not np.isfinite(scores).all() or np.any((scores < 0) | (scores > 1)):
                    raise ValueError("invalid frozen model scores; suspend evaluation")
                ever = int(y.any())
                row = int(np.argmax(y)) - 1 if ever else (len(y) - 1) // 2
                sample = None
                if panel_counts[ever] < 100 and row >= 0:
                    sample = dict(
                        **panel(models[1], history[: row + 1]), ever_septic=ever
                    )
                    np.testing.assert_allclose(
                        sample["base"], scores[1, row], atol=1e-12, rtol=0
                    )
                record = {"y": y.tolist(), "scores": scores.tolist(), "sample": sample}
                checkpoint(db, ref, record)
                records[ref] = record
            record = records[ref]
            if record["sample"] is not None:
                panel_counts[int(any(record["y"]))] += 1
            excluded += int(record["y"][0] == 1)
        if panel_counts != [100, 100] or len(records) != 6051:
            raise ValueError("frozen sample incomplete")
        refs = sorted(records)
        ys = [np.array(records[r]["y"]) for r in refs]
        panels = {k: r["sample"] for k, r in records.items() if r["sample"] is not None}
        secondary = compare(
            panels,
            policies[1]["threshold"],
            policies[1]["instability_delta"],
            ["A"] + ([selected] if selected else []),
            stratify=True,
        )
        # Rule timing is observational. Persist it once so publication is resumable.
        with db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS summaries (name TEXT PRIMARY KEY, value TEXT)"
            )
            db.execute(
                "INSERT OR IGNORE INTO summaries VALUES('panel',?)",
                (json.dumps(secondary),),
            )
        secondary = json.loads(
            db.execute("SELECT value FROM summaries WHERE name='panel'").fetchone()[0]
        )
        report = {
            "freeze_sha256": identity,
            "patients": len(ys),
            "positive_from_first_row": excluded,
            "secondary": secondary,
            "models": {},
        }
        for j, (name, policy) in enumerate(zip(MODELS, policies, strict=True)):
            ps = [np.array(records[r]["scores"][j]) for r in refs]
            subsets = {}
            for hospital in ("all", "A", "B"):
                for exclusion in (False, True):
                    indices = [
                        i
                        for i, r in enumerate(refs)
                        if (hospital == "all" or r[0] == hospital)
                        and (not exclusion or ys[i][0] == 0)
                    ]
                    label = hospital + (
                        "_excluding_positive_from_hour_1" if exclusion else ""
                    )
                    subsets[label] = summarize_clusters(
                        [ys[i] for i in indices],
                        [ps[i] for i in indices],
                        policy["threshold"],
                    )
            report["models"][name] = {
                "model_id": name,
                "artifact_sha256": MODELS[name],
                "split": "test",
                "threshold": policy["threshold"],
                "subsets": subsets,
                "freeze_sha256": identity,
            }
        publish(PUBLIC / "heldout.json", report)
        for output, result in zip(outputs, report["models"].values(), strict=True):
            publish(output, result)
        with db:
            db.execute("UPDATE run SET state='complete' WHERE id=1")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--freeze-sha256", required=True)
    parser.add_argument("--official-reference", required=True, type=Path)
    parser.add_argument(
        "--i-understand-this-uses-the-test-set", required=True, action="store_true"
    )
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()
    run(args.freeze_sha256, args.official_reference, args.resume)
