"""Exact score histograms with patient-cluster multiplicities for percentile intervals."""

import numpy as np
from scipy.sparse import csr_matrix

from vitalx.evidence.evaluate import patient_level
from vitalx.evidence.utility import utility_totals


def ratio(a, b):
    return float(a / b) if b else None


def estimates(scores, pos, neg, utilities):
    positive, negative = pos.sum(), neg.sum()
    n = positive + negative
    counts = pos + neg
    above = np.cumsum(counts[::-1])
    precision = np.cumsum(pos[::-1]) / np.maximum(above, 1)
    bins = np.digitize(scores, np.linspace(0, 1, 11)[1:-1])
    residual = np.bincount(bins, weights=counts * scores - pos, minlength=10)
    observed, best, inactive = utilities
    return {
        "auroc": ratio(pos @ (np.cumsum(neg) - 0.5 * neg), positive * negative),
        "auprc": ratio(pos[::-1] @ precision, positive),
        "brier": ratio(pos @ ((1 - scores) ** 2) + neg @ (scores**2), n),
        "ece": ratio(abs(residual).sum(), n),
        "utility": ratio(observed - inactive, best - inactive),
    }


def summarize_clusters(ys, ps, threshold, n_boot=1000):
    if len(ys) != len(ps) or not ys:
        raise ValueError("expected paired nonempty patient cohorts")
    for y, p in zip(ys, ps, strict=True):
        if (
            y.shape != p.shape
            or y.ndim != 1
            or not y.size
            or not np.isin(y, [0, 1]).all()
            or not np.isfinite(p).all()
            or np.any((p < 0) | (p > 1))
        ):
            raise ValueError("invalid patient scores")
    scores, indices = np.unique(np.concatenate(ps), return_inverse=True)
    groups = np.repeat(np.arange(len(ys)), [len(y) for y in ys])
    y = np.concatenate(ys)

    def histogram(mask):
        return (
            csr_matrix(
                (np.ones(mask.sum()), (groups[mask], indices[mask])), shape=(len(ys), len(scores))
            )
            .transpose()
            .tocsr()
        )

    pos, neg = histogram(y == 1), histogram(y == 0)
    u = np.stack([utility_totals(y, p >= threshold) for y, p in zip(ys, ps, strict=True)])
    positives = np.asarray(pos.sum(axis=1)).ravel()
    negatives = np.asarray(neg.sum(axis=1)).ravel()
    points = estimates(scores, positives, negatives, u.sum(0))
    samples: dict[str, list[float]] = {k: [] for k in points}
    rng = np.random.default_rng(42)
    for _ in range(n_boot):
        weights = np.bincount(rng.integers(len(ys), size=len(ys)), minlength=len(ys))
        draw = estimates(scores, pos @ weights, neg @ weights, weights @ u)
        for k, v in draw.items():
            if v is not None:
                samples[k].append(v)
    above = scores >= threshold
    tp, fp = positives[above].sum(), negatives[above].sum()
    return {
        "patients": len(ys),
        "hours": len(y),
        "positive_hours": int(y.sum()),
        "patient_level": patient_level(ys, ps, threshold),
        "at_threshold": {
            "sensitivity": ratio(tp, positives.sum()),
            "specificity": ratio(negatives.sum() - fp, negatives.sum()),
            "ppv": ratio(tp, tp + fp),
            "flagged_hour_fraction": ratio(tp + fp, len(y)),
        },
        "metrics": {
            k: {
                "point": v,
                "ci95": np.quantile(samples[k], [0.025, 0.975]).tolist() if samples[k] else None,
                "defined_draws": len(samples[k]),
            }
            for k, v in points.items()
        },
    }
