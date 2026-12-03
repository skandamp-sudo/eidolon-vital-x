import numpy as np
from conftest import HEADER, synthetic_rows, write_psv

from vitalx.data.ingest import COL, build_cohort, iter_records, parse_psv_text
from vitalx.data.schema import EXPECTED_COLUMNS, FEATURES, LABEL, patient_id


def kinds(rec):
    return {(i.severity, i.kind) for i in rec.issues}


def test_schema_has_40_features_then_label():
    assert len(FEATURES) == 40
    assert EXPECTED_COLUMNS[-1] == LABEL
    assert EXPECTED_COLUMNS[:40] == FEATURES


def test_valid_record_preserves_missing_values():
    lines = synthetic_rows(8, onset=6)
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p000001", "A")
    assert rec.usable and rec.issues == []
    assert rec.values.shape == (8, 41)
    assert np.isnan(rec.values).any()  # NaN kept, not imputed
    assert rec.values[:, COL[LABEL]].tolist() == [0, 0, 0, 0, 0, 1, 1, 1]


def test_header_mismatch_is_error():
    bad_header = HEADER.replace("HR|", "HeartRate|")
    rec = parse_psv_text("\n".join([bad_header, *synthetic_rows(3)]), "A-p1", "A")
    assert not rec.usable and ("error", "header_mismatch") in kinds(rec)


def test_wrong_field_count_is_reported_with_row():
    lines = synthetic_rows(4)
    lines[2] = lines[2] + "|99"
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p1", "A")
    issue = next(i for i in rec.issues if i.kind == "field_count")
    assert issue.row == 3 and not rec.usable


def test_non_numeric_cell_is_reported():
    lines = synthetic_rows(3)
    cells = lines[1].split("|")
    cells[0] = "abc"
    lines[1] = "|".join(cells)
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p1", "A")
    assert ("error", "non_numeric") in kinds(rec)


def test_non_chronological_and_invalid_label():
    lines = synthetic_rows(4)
    lines[1], lines[2] = lines[2], lines[1]
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p1", "A")
    assert ("error", "non_chronological") in kinds(rec)

    lines = synthetic_rows(3)
    lines[0] = lines[0][:-1] + "2"
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p1", "A")
    assert ("error", "invalid_label") in kinds(rec)


def test_time_gap_is_warning_and_record_kept():
    lines = synthetic_rows(5)
    del lines[2]
    rec = parse_psv_text("\n".join([HEADER, *lines]), "A-p1", "A")
    assert rec.usable and ("warning", "time_gap") in kinds(rec)


def test_empty_file():
    rec = parse_psv_text("", "A-p1", "A")
    assert not rec.usable and ("error", "empty_file") in kinds(rec)


def test_patient_ids_unique_across_hospitals(tmp_path):
    for set_dir in ("training_setA", "training_setB"):
        write_psv(tmp_path / set_dir / "p000001.psv", synthetic_rows(3))
    cohort, _issues, seen = build_cohort(iter_records(tmp_path))
    assert seen == {"A": 1, "B": 1}
    assert sorted(cohort.patient_ids.tolist()) == ["A-p000001", "B-p000001"]
    assert patient_id("B", "p000001") == "B-p000001"


def test_malformed_patient_excluded_but_reported(tmp_path):
    write_psv(tmp_path / "training_setA" / "p000001.psv", synthetic_rows(3))
    write_psv(tmp_path / "training_setA" / "p000002.psv", synthetic_rows(3), header="bad|header")
    cohort, issues, _ = build_cohort(iter_records(tmp_path))
    assert cohort.patient_ids.tolist() == ["A-p000001"]
    assert [i.patient_id for i in issues] == ["A-p000002"]
