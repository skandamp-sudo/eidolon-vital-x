"""Separate notification policies over fixed hourly scores. Aggregates only."""

import json
from time import perf_counter

import numpy as np
from band_baseline import (
    MODEL,
    ROOT,
    cluster_weights,
    cohorts,
    percentile,
    ratio,
    write,
)
from equilibrium import read_stay
from vitalx.core.artifacts import load_model
from vitalx.data.features import LABEL_IDX, TIME_IDX
from vitalx.evidence.utility import utility_totals

NAMES = (
    "hourly",
    "two_of_three",
    "two_consecutive",
    "cooldown_6h",
    "rising_edge",
    "budget_one",
    "hysteresis",
)


def notifications(name, p, t, tau):
    high = p >= tau
    if name == "hourly":
        return high
    out = np.zeros(len(p), bool)
    last = -np.inf
    armed = True
    for i, v in enumerate(high):
        if name == "two_of_three":
            out[i] = v and high[: i + 1][t[: i + 1] > t[i] - 3].sum() >= 2
        elif name == "two_consecutive":
            out[i] = v and i > 0 and t[i] - t[i - 1] == 1 and high[i - 1]
        elif name == "cooldown_6h":
            out[i] = v and t[i] - last >= 6
        elif name == "rising_edge":
            out[i] = v and (i == 0 or not high[i - 1])
        elif name == "budget_one":
            out[i] = v and not np.isfinite(last)
        elif name == "hysteresis":
            if p[i] < 0.8 * tau:
                armed = True
            out[i] = armed and v
            if out[i]:
                armed = False
        else:
            raise ValueError("unknown policy")
        if out[i]:
            last = t[i]
    return out


def run():
    start = perf_counter()
    patients, hashes, folds = cohorts()
    model = load_model(MODEL)[0]
    tau = json.loads((ROOT / "release-models" / MODEL / "policy.json").read_text())[
        "threshold"
    ]
    samples = []
    records = []
    for ref, group in folds[1]:
        h = read_stay(ref, patients, hashes)
        samples.append(
            (h[:, LABEL_IDX].astype(bool), model.predict_hourly(h), h[:, TIME_IDX])
        )
        records.append(dict(ref=ref, group=group))
    w = cluster_weights(records)
    summaries = {}
    for name in NAMES:
        counts = []
        leads = []
        delays = []
        for y, p, t in samples:
            m = notifications(name, p, t, tau)
            pos = np.flatnonzero(y)
            onset = t[pos[0]] + 6 if len(pos) and pos[0] > 0 else None
            before = np.flatnonzero(m & (t < onset)) if onset is not None else []
            clean_before = (
                np.flatnonzero((p >= tau) & (t < onset)) if onset is not None else []
            )
            if len(before):
                leads.append(onset - t[before[0]])
                if len(clean_before):
                    delays.append(t[before[0]] - t[clean_before[0]])
            obs, best, inactive = utility_totals(y, m)
            counts.append(
                [
                    sum(m & y),
                    sum(m & ~y),
                    sum(~m & y),
                    sum(~m & ~y),
                    len(y),
                    int(not y.any()),
                    int(not y.any() and m.any()),
                    int(onset is not None),
                    int(bool(len(before))),
                    obs - inactive,
                    best - inactive,
                    int(len(clean_before) > 0 and not len(before)),
                    sum(y & (p >= tau) & ~m),
                ]
            )
        a = np.array(counts).T
        (
            tp,
            fp,
            fn,
            tn,
            n,
            never,
            never_alert,
            onsets,
            det,
            u,
            ideal,
            lost,
            suppressed,
        ) = a

        def estimate(num, den):
            num, den = np.array(num), np.array(den)
            denom = w @ den
            draws = np.divide(
                w @ num, denom, out=np.full(len(w), np.nan), where=denom != 0
            )
            return dict(point=ratio(num.sum(), den.sum()), **percentile(draws))

        def quartiles(x):
            return np.quantile(x, [0.25, 0.5, 0.75]).tolist() if x else None

        summaries[name] = dict(
            sensitivity=estimate(tp, tp + fn),
            specificity=estimate(tn, tn + fp),
            ppv=estimate(tp, tp + fp),
            npv=estimate(tn, tn + fn),
            false_notifications_per_recorded_day=estimate(24 * fp, n),
            notifications_per_recorded_day=estimate(24 * (tp + fp), n),
            never_septic_notification_rate=estimate(never_alert, never),
            detectable_onset_stay_detection=estimate(det, onsets),
            challenge_utility=estimate(u, ideal),
            detected=int(det.sum()),
            eligible_septic=int(onsets.sum()),
            lost_pre_onset_detection=int(lost.sum()),
            missed_positive_hours=int(fn.sum()),
            suppressed_baseline_positive_alert_hours=int(suppressed.sum()),
            lead_hours_quartiles=quartiles(leads),
            delay_hours_paired_detections_quartiles=quartiles(delays),
        )
    write(
        "ALERT-POLICY-RESULTS.json",
        dict(
            assessment_stays=len(samples),
            recorded_hours=sum(len(y) for y, _, _ in samples),
            definition="One positive notification pulse at eligible recorded hours; underlying model alerts remain visible.",
            elapsed_seconds=perf_counter() - start,
            policies=summaries,
        ),
    )


if __name__ == "__main__":
    run()
