"""Paired physical panel comparison on the declared assessment fold."""

import json

import numpy as np
from band_baseline import MODEL, OUT, ROOT, cohorts, hours, write
from equilibrium import panel, read_stay
from vitalx.core.artifacts import load_model
from vitalx.core.features import patient_features
from vitalx.data.features import LABEL_IDX
from vitalx.lab.physical import physical_panel, transform


def run():
    patients, hashes, folds = cohorts()
    model = load_model(MODEL)[0]
    policy = json.loads((ROOT / "release-models" / MODEL / "policy.json").read_text())
    tau, margin = policy["threshold"], policy["instability_delta"]
    totals = {}
    for ref, group in folds[1]:
        rows = read_stay(ref, patients, hashes)
        for row in hours(ref, rows):
            h = rows[: row + 1]
            y = int(h[-1, LABEL_IDX])
            legacy = panel(model, h)
            clean = legacy["base"]
            physical = model.predict_features(
                np.stack(
                    [patient_features(transform(h, i))[-1] for i in physical_panel()]
                )
            )
            for family, scores in [
                ("physical", physical),
                ("legacy", np.array(legacy["scores"])),
            ]:
                if not np.isfinite(scores).all():
                    raise ValueError("unscorable panel")
                crossed = (scores >= tau) != (clean >= tau)
                wrong = (scores >= tau) != y
                width = float(np.ptp(np.r_[clean, scores]))
                a = totals.setdefault(
                    family + str(y),
                    dict(
                        hours=0,
                        faults=0,
                        induced=0,
                        corrected=0,
                        requests=0,
                        widths=[],
                        squared_error=0.0,
                        sum_risks=0.0,
                        positives=0,
                    ),
                )
                a["hours"] += 1
                a["faults"] += len(scores)
                a["induced"] += int((wrong & crossed).sum())
                a["corrected"] += int((~wrong & crossed).sum())
                a["requests"] += int(crossed.any() or width >= margin)
                a["widths"].append(width)
                a["squared_error"] += float(np.sum((scores - y) ** 2))
                a["sum_risks"] += float(scores.sum())
                a["positives"] += y * len(scores)
    for a in totals.values():
        a["median_width"] = float(np.median(a.pop("widths")))
        a["brier"] = a.pop("squared_error") / a["faults"]
        a["mean_risk"] = a.pop("sum_risks") / a["faults"]
    previous = json.loads((OUT / "POSITIVE-NEGATIVE-FAULT-RESULTS.json").read_text())
    for y in ("0", "1"):
        assert totals["legacy" + y]["induced"] == previous[y]["induced"]
    write("PHYSICAL-PANEL-RESULTS.json", totals)


if __name__ == "__main__":
    run()
