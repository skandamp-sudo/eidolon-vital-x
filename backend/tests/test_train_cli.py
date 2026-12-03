"""The training CLI on a synthetic cohort: calibrates on calibration rows, never reads test rows."""

import json

from vitalx.core import artifacts, train
from vitalx.data import pipeline


def test_cli_full_fit_calibrates_and_never_touches_test(tmp_path, monkeypatch, synthetic_raw):
    pipeline.run(synthetic_raw, tmp_path / "processed")
    for var, sub in [("VITALX_DATA_DIR", ""), ("VITALX_MODELS_DIR", "models"),
                     ("VITALX_RESULTS_DIR", "results")]:
        monkeypatch.setenv(var, str(tmp_path / sub))
    seen: list[str] = []
    real = train.select_patients

    def spy(cohort, manifest, split, *a, **k):
        seen.append(split)
        return real(cohort, manifest, split, *a, **k)

    monkeypatch.setattr(train, "select_patients", spy)
    assert train.main(["--model", "logistic", "--train-fraction", "1.0",
                       "--calibrate", "--save"]) == 0
    assert seen == ["train", "calibration"]
    report = json.loads(next((tmp_path / "results").glob("*.json")).read_text())
    assert report["scope"].startswith("DEVELOPMENT") and "not used" in report["scope"]
    assert set(report["calibration_split"]) == {"uncalibrated", "calibrated_in_sample"}
    model, meta = artifacts.load_model(report["model_id"])
    assert model.calibrator is not None and meta["smoke_test"] is False
    assert set(report["cv_mean"]) == {"auroc", "auprc", "brier", "ece"}
    assert report["train_patients"] > 0 and report["calibration_patients"] > 0
