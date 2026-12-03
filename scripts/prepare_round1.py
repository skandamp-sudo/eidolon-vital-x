"""Build a private replay directory using only manifest-approved calibration stays."""

import csv
import hashlib
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from vitalx.data import paths
from vitalx.data.features import LABEL_IDX
from vitalx.data.ingest import build_cohort, parse_psv_file
from vitalx.data.schema import HOSPITAL_SETS

# Frozen manifest used to fit the selected HGB.
EXPECTED = "f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017"


def main(destination: Path) -> None:
    manifest = paths.split_manifest_path()
    if hashlib.sha256(manifest.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("Unexpected split manifest")
    records = []
    counts: Counter[tuple[str, bool]] = Counter()
    with manifest.open(newline="") as source:
        for row in csv.DictReader(source):
            if row["split"] != "calibration":
                continue
            hospital, filename = row["patient_id"].split("-")
            if hospital not in HOSPITAL_SETS or not re.fullmatch(r"p\d{6}", filename):
                raise ValueError("Invalid patient reference")
            group = (hospital, row["sepsis"] == "1")
            if counts[group] >= 6:
                continue
            record = parse_psv_file(
                paths.raw_dir() / HOSPITAL_SETS[hospital] / (filename + ".psv"),
                hospital,
            )
            if not record.usable or record.values is None:
                raise ValueError("Unusable calibration record")
            positive = np.flatnonzero(record.values[:, LABEL_IDX] == 1)
            if bool(positive.size) != group[1]:
                raise ValueError("Manifest label mismatch")
            if 24 <= len(record.values) <= 240 and (
                not positive.size or positive[0] >= 12
            ):
                records.append(record)
                counts[group] += 1
            if len(records) == 24:
                break
    if len(records) != 24:
        raise ValueError("Incomplete calibration sample")
    destination.mkdir(mode=0o700, parents=True, exist_ok=False)
    processed = destination / "processed"
    processed.mkdir()
    cohort, _, _ = build_cohort(iter(records))
    cohort.save(processed / "cohort.npz")
    with (processed / manifest.name).open("w", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["patient_id", "split"])
        writer.writerows((record.patient_id, "calibration") for record in records)
    shutil.copyfile(paths.summary_path(), processed / "dataset_summary.json")
    print("Prepared 24 calibration replay stays and the original aggregate summary.")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
