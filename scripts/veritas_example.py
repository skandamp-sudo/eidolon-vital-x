"""Select the first eligible synthetic perturbation in a documented deterministic order."""

import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from band_baseline import MODEL, write
from local import check_model
from vitalx.core.artifacts import load_model
from vitalx.guard.research import assess
from vitalx.lab.flip import assess as flip
from vitalx.lab.physical import Intervention, transform
from vitalx.lab.synthetic import synthetic_rows


def run():
    with TemporaryDirectory(prefix="veritas-witness-") as directory:
        snapshot = Path(directory) / MODEL
        check_model(snapshot)
        with patch.dict(os.environ, {"VITALX_MODELS_DIR": directory}):
            model = load_model(MODEL)[0]
        tau = json.loads((snapshot / "policy.json").read_text())["threshold"]
    examined = 0
    for ref in ("SYN-001", "SYN-002"):
        rows = synthetic_rows(ref)
        for hour in range(6, len(rows) + 1):
            h = rows[:hour]
            baseline = float(model.predict_hourly(h)[-1])
            old = assess(h)
            for channel, step in [
                ("Temp", 0.1),
                ("O2Sat", 1),
                ("HR", 1),
                ("SBP", 1),
                ("MAP", 1),
                ("Resp", 1),
            ]:
                for delta in (-step, step):
                    examined += 1
                    q = transform(
                        h, Intervention("example", "bias", ((channel, delta),))
                    )
                    result = float(model.predict_hourly(q)[-1])
                    if (result >= tau) == (baseline >= tau):
                        continue
                    if any(
                        f["channel"] == channel for f in old + assess(q)
                    ) or old != assess(q):
                        continue
                    witness = flip(model, h, tau, channel, step, 6, 33)
                    write(
                        "SYNTHETIC-FLIP.json",
                        {
                            "selected_retrospectively": True,
                            "synthetic": ref,
                            "hour": hour,
                            "channel": channel,
                            "shift": delta,
                            "unit": witness["unit"],
                            "baseline": baseline,
                            "altered": result,
                            "threshold": tau,
                            "attempts": examined,
                            "new_guard_findings": 0,
                            "search": witness,
                        },
                    )
                    return
    write(
        "SYNTHETIC-FLIP.json",
        {"status": "no qualifying synthetic witness", "attempts": examined},
    )


if __name__ == "__main__":
    run()
