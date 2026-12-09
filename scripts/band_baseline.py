"""Preregistered calibration-only study. Writes aggregate outputs only."""

import csv
import hashlib
import json
from collections import Counter
from time import perf_counter

import numpy as np
from equilibrium import ROOT, inputs, key, panel, read_checked, read_stay
from vitalx.core.artifacts import load_model
from vitalx.data.features import LABEL_IDX, TIME_IDX

MODEL = "hgb-fa94417d2666aacf"
OUT = ROOT / "artifacts/veritas"
SEED = 20261209


def rank(salt, ref):
    return hashlib.sha256(f"veritas1/{salt}/{ref}".encode()).hexdigest()


def cohorts():
    patients, hashes = inputs("calibration")
    prior = read_checked(
        ROOT / "artifacts/round1/processed/split_manifest.csv",
        "52e5a5ff02bd863fcde9aee220fb03e311b6790e70c47f57619be4723646e8e3",
    )
    pool = set(patients) - {r["patient_id"] for r in prior}
    pool.difference_update(sorted(pool, key=key)[:600])
    folds = [[], []]
    for group, size in [(0, 300), (1, 100)]:
        refs = sorted(
            (r for r in pool if int(patients[r]["sepsis"]) == group),
            key=lambda r: rank("stay", r),
        )[:size]
        if len(refs) != size:
            raise ValueError("insufficient eligible stays")
        for i, ref in enumerate(refs):
            folds[i % 2].append((ref, group))
    return patients, hashes, folds


def hours(ref, rows):
    for y in [0, 1]:
        eligible = np.flatnonzero(
            (rows[:, LABEL_IDX] == y)
            & (rows[:, TIME_IDX] >= 1)
            & (rows[:, TIME_IDX] <= 400)
            & (np.arange(len(rows)) < 400)
        )
        if len(eligible):
            yield int(eligible[int(rank(f"hour{y}", ref), 16) % len(eligible)])


def collect(model, patients, hashes, fold):
    records = []
    for ref, group in fold:
        stay = read_stay(ref, patients, hashes)
        for row in hours(ref, stay):
            prefix = stay[: row + 1]
            start = perf_counter()
            p = model.predict_hourly(prefix)[-1]
            base_ms = (perf_counter() - start) * 1000
            result = panel(model, prefix)
            if (
                result["base"] != p
                or not np.isfinite(np.asarray(result["scores"], float)).all()
            ):
                raise ValueError("incomplete or inconsistent panel; suspend comparison")
            records.append(dict(result, ref=ref, group=group, row=row, base_ms=base_ms))
    return records


def write(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2, allow_nan=False) + "\n")


def band_width(distances, target):
    candidates = np.r_[0.0, np.nextafter(np.unique(distances), np.inf)]
    return float(
        min(candidates, key=lambda k: (abs(np.mean(distances < k) - target), k))
    )


def characterize(records, tau, margin):
    base = np.array([r["base"] for r in records])
    p = np.array([r["scores"] for r in records])
    y = np.array([r["y"] for r in records])
    alert = p >= tau
    cross = alert != (base[:, None] >= tau)
    wrong = alert != y[:, None]
    width = np.ptp(np.column_stack([base, p]), axis=1)
    flags = np.array([r["flags"] for r in records])
    tie = np.array([rank("tie", f"{r['ref']}/{r['row']}") for r in records])
    rnd = np.array([rank(f"random{SEED}", f"{r['ref']}/{r['row']}") for r in records])
    distance = abs(base - tau)
    return dict(
        distance=distance,
        V1=cross.any(1) | (width >= margin),
        GUARD=flags.any(1),
        crossing=cross.any(1),
        integrity_crossing=(cross & flags).any(1),
        ranked_order=np.lexsort((tie, -width, -cross.sum(1))),
        band_order=np.lexsort((tie, distance)),
        random_order=np.argsort(rnd),
        wrong=wrong,
        induced=wrong & cross,
        corrected=~wrong & cross,
        unchanged_correct=~wrong & ~cross,
        unchanged_wrong=wrong & ~cross,
        y=y,
        baseline_wrong=(base >= tau) != y,
    )


def top(order, count):
    chosen = np.zeros(len(order), dtype=bool)
    chosen[order[:count]] = True
    return chosen


def ratio(a, b):
    return float(a / b) if b else None


def percentile(values):
    valid = values[np.isfinite(values)]
    return {
        "ci95": np.quantile(valid, [0.025, 0.975]).tolist() if len(valid) else None,
        "defined_draws": len(valid),
    }


def cluster_weights(records):
    patients = sorted({r["ref"] for r in records})
    group = {r["ref"]: r["group"] for r in records}
    rng = np.random.default_rng(SEED)
    weights = np.zeros((1000, len(patients)), dtype=int)
    for s in (0, 1):
        ix = [i for i, ref in enumerate(patients) if group[ref] == s]
        for row in weights:
            np.add.at(row, rng.choice(ix, size=len(ix), replace=True), 1)
    indices = {r: i for i, r in enumerate(patients)}
    return weights[:, [indices[r["ref"]] for r in records]]


def stats(d, review, w):
    wrong = d["wrong"].sum(1)
    harm = d["induced"].sum(1)
    captured = harm * review
    retained = wrong * ~review
    scorable = (~review).astype(int) * d["wrong"].shape[1]

    def rate(num, den):
        a, b = w @ num.astype(int), w @ den.astype(int)
        draws = np.divide(a, b, out=np.full(len(w), np.nan), where=b != 0)
        return {"point": ratio(num.sum(), den.sum()), **percentile(draws)}, draws

    capture, capture_draw = rate(captured, harm)
    error, error_draw = rate(retained, scorable)
    coverage, _ = rate(~review, np.ones(len(review)))
    precision, _ = rate(review & (harm > 0), review)
    result = dict(
        reviews=int(review.sum()),
        coverage=coverage,
        capture=capture,
        retained_error=error,
        retained_wrong=int(retained.sum()),
        retained_scorable=int(scorable.sum()),
        verification_precision_hours=precision,
        induced_flagged=int(captured.sum()),
        induced_missed=int((harm - captured).sum()),
        false_alerts_flagged=int(captured[d["y"] == 0].sum()),
        missed_alerts_flagged=int(captured[d["y"] == 1].sum()),
    )
    return result, (capture_draw, error_draw)


def run():
    start = perf_counter()
    patients, hashes, folds = cohorts()
    model = load_model(MODEL)[0]
    policy = json.loads((ROOT / "release-models" / MODEL / "policy.json").read_text())
    tau, margin = policy["threshold"], policy["instability_delta"]
    dev, assess = [collect(model, patients, hashes, f) for f in folds]
    a, b = [characterize(records, tau, margin) for records in (dev, assess)]
    k = band_width(a["distance"], a["V1"].mean())
    weights = cluster_weights(assess)
    n = len(assess)
    start_policies = perf_counter()
    rules = {
        name: b[name] for name in ("V1", "GUARD", "crossing", "integrity_crossing")
    }
    rules.update(no_review=np.zeros(n, bool), band_fixed=b["distance"] < k)
    for order in ("band", "random", "ranked"):
        rules[order + "_matched"] = top(b[order + "_order"], b["V1"].sum())
        for budget in sorted(set(range(0, 101, 10)) | {25}):
            rules[f"{order}_{budget}"] = top(b[order + "_order"], n * budget // 100)
    decision_ms = (perf_counter() - start_policies) * 1000
    results, draws = {}, {}
    for name, mask in rules.items():
        results[name], draws[name] = stats(b, mask, weights)
    paired = {}
    for i, metric in enumerate(["capture", "retained_error"]):
        u, v = results["V1"][metric]["point"], results["band_matched"][metric]["point"]
        paired[metric] = {
            "point": u - v if u is not None and v is not None else None,
            **percentile(draws["V1"][i] - draws["band_matched"][i]),
        }
    transitions = {}
    for label in (0, 1):
        select = b["y"] == label
        transitions[str(label)] = dict(
            assessment_hours=int(select.sum()),
            scorable=int(select.sum() * 36),
            baseline_errors=int(b["baseline_wrong"][select].sum()),
            **{
                key: int(b[key][select].sum())
                for key in (
                    "induced",
                    "corrected",
                    "unchanged_correct",
                    "unchanged_wrong",
                )
            },
        )
    primary = dict(
        protocol_sha256=hashlib.sha256(
            (OUT / "RESEARCH-PROTOCOL.md").read_bytes()
        ).hexdigest(),
        model=MODEL,
        threshold=tau,
        development_stays=len(folds[0]),
        assessment_stays=len(folds[1]),
        development_hours=len(dev),
        assessment_hours=n,
        band_k=k,
        dev_v1_reviews=int(a["V1"].sum()),
        bootstrap_replicates=1000,
        seed=SEED,
        timing_ms_median={
            c: float(np.median([r[c] for r in assess]))
            for c in ["base_ms", "panel_ms", "guard_ms"]
        },
        policy_mask_construction_batch_ms=decision_ms,
        paired_v1_minus_matched_band=paired,
        elapsed_seconds=perf_counter() - start,
        policies=results,
    )
    write("BASELINE-COMPARISON.json", primary)
    write("POSITIVE-NEGATIVE-FAULT-RESULTS.json", transitions)
    with (OUT / "BASELINE-COMPARISON.csv").open("w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(
            [
                "policy",
                "reviews",
                "coverage",
                "capture",
                "retained_error",
                "precision_hours",
                "induced_flagged",
                "induced_missed",
            ]
        )
        for name, r in results.items():
            writer.writerow(
                [
                    name,
                    r["reviews"],
                    *[
                        r[k]["point"]
                        for k in [
                            "coverage",
                            "capture",
                            "retained_error",
                            "verification_precision_hours",
                        ]
                    ],
                    r["induced_flagged"],
                    r["induced_missed"],
                ]
            )
    return primary


if __name__ == "__main__":
    run()
