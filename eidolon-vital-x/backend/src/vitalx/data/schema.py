"""PhysioNet/CinC Challenge 2019 schema and the predictor/label boundary.

The 40 input variables appear in this exact order in every .psv header, followed by SepsisLabel.
SepsisLabel is already shifted by the challenge: for sepsis patients it is 1 when
t >= t_sepsis - 6 hours. It must never be shifted again and never used as a predictor.
"""

from __future__ import annotations

VITALS = ("HR", "O2Sat", "Temp", "SBP", "MAP", "DBP", "Resp", "EtCO2")
LABS = (
    "BaseExcess", "HCO3", "FiO2", "pH", "PaCO2", "SaO2", "AST", "BUN", "Alkalinephos",
    "Calcium", "Chloride", "Creatinine", "Bilirubin_direct", "Glucose", "Lactate", "Magnesium",
    "Phosphate", "Potassium", "Bilirubin_total", "TroponinI", "Hct", "Hgb", "PTT", "WBC",
    "Fibrinogen", "Platelets",
)
DEMOGRAPHICS = ("Age", "Gender", "Unit1", "Unit2", "HospAdmTime", "ICULOS")

FEATURES: tuple[str, ...] = VITALS + LABS + DEMOGRAPHICS
LABEL = "SepsisLabel"
EXPECTED_COLUMNS: tuple[str, ...] = FEATURES + (LABEL,)
TIME_COLUMN = "ICULOS"

# Identifier columns added by ingestion. They are bookkeeping only, never model inputs.
PATIENT_ID = "patient_id"
HOSPITAL = "hospital"
NON_PREDICTORS = frozenset({LABEL, PATIENT_ID, HOSPITAL})

HOSPITAL_SETS = {"A": "training_setA", "B": "training_setB"}

assert len(FEATURES) == 40 and len(set(FEATURES)) == 40


def predictor_columns(columns: list[str] | tuple[str, ...] = FEATURES) -> list[str]:
    """Columns allowed as model inputs: the given columns minus labels and identifiers."""
    return [c for c in columns if c not in NON_PREDICTORS]


def patient_id(hospital: str, record_name: str) -> str:
    """Globally unique patient identifier, e.g. ('A', 'p000001') -> 'A-p000001'."""
    if hospital not in HOSPITAL_SETS:
        raise ValueError(f"unknown hospital set {hospital!r}")
    return f"{hospital}-{record_name}"
