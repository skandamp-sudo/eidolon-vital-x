"""Calibration analysis on the assessment stays already used to fit the original calibrator."""

import json
from time import perf_counter

import numpy as np
from scipy.optimize import brentq, minimize
from scipy.special import expit, logit
from band_baseline import MODEL, OUT, cluster_weights, cohorts, percentile, write
from equilibrium import read_stay
from vitalx.core.artifacts import load_model
from vitalx.data.features import LABEL_IDX


def analyze(ys, ps, weights):
    y, p = np.concatenate(ys), np.concatenate(ps)
    if (
        not np.isfinite(p).all()
        or not np.all((0 <= p) & (p <= 1))
        or not np.isin(y, [0, 1]).all()
    ):
        raise ValueError("invalid outcomes or probabilities")
    bins = np.minimum((p * 10).astype(int), 9)
    distribution = []
    for i in range(10):
        m = bins == i
        distribution.append(
            dict(
                lower=i / 10,
                upper=(i + 1) / 10,
                n=int(m.sum()),
                positives=int(y[m].sum()),
                mean_predicted=float(p[m].mean()) if m.any() else None,
                observed=float(y[m].mean()) if m.any() else None,
            )
        )
    brier = np.array([np.sum((a - b) ** 2) for a, b in zip(ys, ps, strict=True)])
    n = np.array([len(x) for x in ys])
    signed = np.array([np.sum(b - a) for a, b in zip(ys, ps, strict=True)])

    def estimate(v):
        return dict(
            point=float(v.sum() / n.sum()), **percentile((weights @ v) / (weights @ n))
        )

    x = logit(np.clip(p, 1e-6, 1 - 1e-6))
    intercept = slope = offset = None
    if len(np.unique(y)) == 2:
        offset = float(brentq(lambda a: np.sum(expit(a + x) - y), -64, 64))
        if (
            np.ptp(x) > 0
            and x[y == 0].max() > x[y == 1].min()
            and x[y == 1].max() > x[y == 0].min()
        ):

            def objective(b):
                z = b[0] + b[1] * x
                residual = expit(z) - y
                return np.logaddexp(0, z).sum() - z @ y, np.array(
                    [residual.sum(), residual @ x]
                )

            fit = minimize(objective, [0.0, 1.0], jac=True, method="L-BFGS-B")
            if fit.success and np.all(np.isfinite(fit.x)):
                intercept, slope = map(float, fit.x)
    return dict(
        stays=len(ys),
        hours=len(y),
        positives=int(y.sum()),
        prevalence=float(y.mean()),
        brier=estimate(brier),
        predicted_minus_observed=estimate(signed),
        citl_logit_offset=offset,
        calibration_slope=slope,
        joint_intercept=intercept,
        logit_clip=1e-6,
        ece=float(
            sum(
                abs(r["mean_predicted"] - r["observed"]) * r["n"] / len(y)
                for r in distribution
                if r["n"]
            )
        ),
        bins=distribution,
        prediction_quantiles=np.quantile(p, [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]).tolist(),
    )


def run():
    start = perf_counter()
    patients, hashes, folds = cohorts()
    model = load_model(MODEL)[0]
    ys, ps = [], []
    for ref, _ in folds[1]:
        h = read_stay(ref, patients, hashes)
        ys.append(h[:, LABEL_IDX])
        ps.append(model.predict_hourly(h))
    w = cluster_weights([dict(ref=ref, group=g) for ref, g in folds[1]])
    result = analyze(ys, ps, w)
    panels = json.loads((OUT / "PHYSICAL-PANEL-RESULTS.json").read_text())
    result["perturbed_assessment_hours"] = {}
    for family in ["legacy", "physical"]:
        rows = [panels[family + str(y)] for y in [0, 1]]
        n = sum(r["faults"] for r in rows)
        result["perturbed_assessment_hours"][family] = dict(
            scenarios=n,
            brier=sum(r["brier"] * r["faults"] for r in rows) / n,
            predicted_minus_observed=sum(
                r["mean_risk"] * r["faults"] - r["positives"] for r in rows
            )
            / n,
        )
    result["elapsed_seconds"] = perf_counter() - start
    write("CALIBRATION-ANALYSIS.json", result)


if __name__ == "__main__":
    run()
