"""Verify the official, hash-pinned utility function against synthetic patients only."""

import ast
import hashlib
from pathlib import Path

import numpy as np
from vitalx.evidence.utility import normalized_utility, utility_totals

REFERENCE = "26b8b26267ed32e8b7a7a27e45201cfc8c6640e717ba4cdc1f452b32f12b99e5"


def verify(path: Path):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != REFERENCE:
        raise ValueError("official scorer fingerprint mismatch")
    # Only the reviewed numerical function, no module imports, CLI or filesystem code.
    functions = [
        f
        for f in ast.parse(data).body
        if isinstance(f, ast.FunctionDef) and f.name == "compute_prediction_utility"
    ]
    namespace = {"np": np}
    exec(  # noqa: S102 - hash-pinned, reviewed arithmetic function only
        compile(ast.Module(body=functions, type_ignores=[]), str(path), "exec"),
        namespace,
    )
    reference = namespace["compute_prediction_utility"]
    rng = np.random.default_rng(83)
    ys, predictions, triples = [], [], []
    for length in (1, 4, 18, 40):
        for first in range(length + 1):
            y = (np.arange(length) >= first).astype(int)
            best = np.zeros(length)
            if first < length:
                best[max(0, first - 6) : first + 10] = 1
            zero = np.zeros(length)
            for pred in (zero, np.ones(length), rng.integers(2, size=length)):
                totals = [reference(y, p) for p in (pred, best, zero)]
                np.testing.assert_allclose(utility_totals(y, pred), totals, atol=1e-12)
                ys.append(y)
                predictions.append(pred)
                triples.append(totals)
    obs, best, zero = np.sum(triples, axis=0)
    np.testing.assert_allclose(
        normalized_utility(ys, predictions), (obs - zero) / (best - zero), atol=1e-12
    )
    return len(ys)


if __name__ == "__main__":
    import sys

    print(
        verify(Path(sys.argv[1])),
        "synthetic trajectories matched the official reference",
    )
