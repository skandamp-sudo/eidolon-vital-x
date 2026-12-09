"""LIVEWIRE regression tests use generated observations and fake manifest fixtures only."""

import csv
import hashlib
from pathlib import Path

import numpy as np
import pytest
from fastapi import HTTPException

from vitalx.api import cloud, predict, studio
from vitalx.api import studio_data as data
from vitalx.api.schemas import FaultScenarioIn, StabilityRequest
from vitalx.core.features import patient_features
from vitalx.data.schema import EXPECTED_COLUMNS, FEATURES


def synthetic(hour: int = 1, **values: str) -> str:
    record = {"ICULOS": str(hour), "HR": "80", **values}
    return ",".join(["1", *(record.get(name, "") for name in FEATURES)])


def content(*rows: str) -> str:
    return "\n".join([",".join(data.SYN_HEADER), *rows])


@pytest.mark.parametrize(
    "text",
    [
        content(),
        content(synthetic(2)),
        content(synthetic(), synthetic(3)),
        content(synthetic(Temp="98.6")),
        content(synthetic(Gender="2")),
        content(synthetic(HR="inf")),
        content(synthetic(HR="")),
        content(synthetic(HR="text")),
        content(synthetic()).replace("Temp[degC]", "Temp[degF]"),
        content(*[synthetic(i) for i in range(1, 98)]),
        "x" * (data.MAX_BYTES + 1),
    ],
)
def test_synthetic_validation(text: str) -> None:
    with pytest.raises(ValueError):
        data.parse_table(text, True)


def test_missing_values_and_label_boundary() -> None:
    rows = data.parse_table(content(synthetic(), synthetic(2, HR="", Temp="37")), True)
    assert rows.shape == (2, 41)
    assert np.isnan(rows[:, -1]).all() and np.isnan(rows[1, 0])
    changed = rows.copy()
    changed[:, -1] = 1
    np.testing.assert_equal(patient_features(rows), patient_features(changed))


def test_history_approval_and_preview(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    raw = tmp_path / "raw"
    inputs = raw / "training_setA"
    inputs.mkdir(parents=True)
    processed = tmp_path / "processed"
    processed.mkdir()
    values = ["NaN"] * 41
    values[0], values[-2], values[-1] = "78", "3", "0"
    psv = "|".join(EXPECTED_COLUMNS) + "\n" + "|".join(values) + "\n"
    (inputs / "p000001.psv").write_bytes(psv.encode())
    inventory = raw / "MANIFEST.csv"
    with inventory.open("w", newline="") as file:
        csv.writer(file).writerows(
            [
                ["set_dir", "name", "sha256"],
                ["training_setA", "p000001.psv", hashlib.sha256(psv.encode()).hexdigest()],
            ]
        )
    split = processed / "split_manifest.csv"
    split.write_text("patient_id,split\nA-p000002,test\nA-p000001,calibration\n")
    monkeypatch.setattr(data, "RAW_SHA", hashlib.sha256(inventory.read_bytes()).hexdigest())
    monkeypatch.setattr(data, "SPLIT_SHA", hashlib.sha256(split.read_bytes()).hexdigest())
    monkeypatch.setenv("VITALX_STUDIO_SOURCE", str(tmp_path))
    monkeypatch.setenv("VITALX_STUDIO_LOCAL", "1")
    stays = data.catalog()
    assert len(stays) == 1  # test fixture has no observation file to open
    key = next(iter(stays))
    assert data.signature(data.parse_table(psv.replace("|", ","), False)) == key
    item = studio.preview(studio.Input(key=key))
    assert item["fields"] == list(FEATURES)
    assert item["rows"][0][0] == 78 and item["rows"][0][-1] == 3
    assert item["rows"][0][1] is None
    with pytest.raises(HTTPException, match="outside the approved"):
        studio.preview(studio.Input(key="0" * 64))
    data.library.cache_clear()
    (inputs / "p000001.psv").write_text(psv.replace("78", "79"))
    with pytest.raises(HTTPException, match="fingerprint"):
        data.catalog()


def test_retention_limits_and_cloud_exclusion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VITALX_STUDIO_LOCAL", "1")
    clock = [0.0]
    monkeypatch.setattr(data, "monotonic", lambda: clock[0])
    monkeypatch.setattr(data, "SYNTHETIC", data.OrderedDict())
    rows = data.parse_table(content(synthetic()), True)
    refs = [data.retain(rows) for _ in range(17)]
    assert len(data.SYNTHETIC) == 16
    with pytest.raises(HTTPException):
        data.resolve(refs[0])
    assert data.resolve(refs[-1])[1] == "synthetic"
    clock[0] = 3601
    with pytest.raises(HTTPException):
        data.resolve(refs[-1])
    with pytest.raises(HTTPException):
        cloud.check_case(data.MODEL, refs[-1])
    assert not any(
        getattr(route, "path", "").startswith("/api/studio") for route in cloud.app.routes
    )


def test_imports_require_frozen_model_and_threshold() -> None:
    ref = "LW-S-" + "1" * 32
    with pytest.raises(HTTPException, match="frozen model"):
        predict._resolve("other-model", ref)
    scenario = FaultScenarioIn(
        measurement="HR", kind="scale", params={"start_hour": 1, "factor": 0.85}
    )
    request = StabilityRequest(
        model_id=data.MODEL, patient_ref=ref, hour=1, scenarios=[scenario], threshold=0.5
    )
    with pytest.raises(HTTPException, match="frozen threshold"):
        predict.stability(request)
