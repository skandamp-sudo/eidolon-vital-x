# GUARD research v1

Applied to the selected recorded hour using only its prefix. Each emitted finding carries its hour, channel, severity and source. Clinical and measurement concerns can coexist. The frozen V1 policy keeps its original structural GUARD configuration.

| Rule | Unit, boundary and severity | Applicability and limitation | Basis |
|---|---|---|---|
| Temperature | °C below 35, clinical concern | CDC body-temperature guidance. Measurement site, core temperature and cause cannot be inferred from an hourly chart. 32.64 °C can be real. | [CDC hypothermia guidance, 2024](https://www.cdc.gov/winter-weather/prevention/index.html) |
| Saturation | % outside inclusive 0–100, invalid | Pulse oximetry percentage. A result within the scale may still be inaccurate. | [PhysioNet 2019 data dictionary v1.0.0](https://physionet.org/content/challenge-2019/1.0.0/), [FDA pulse oximetry limitations](https://www.fda.gov/medical-devices/products-and-medical-procedures/pulse-oximeters) |
| Nonfinite or unordered | Infinity invalid, NaN missing, non-increasing ICULOS rejected | Numeric representation and dataset hour order. Existing Studio rejects invalid values at import. | PhysioNet dictionary above |
| Missing, stale, frozen | Selected unrecorded vitals, last observed age >4 h vital or >48 h lab, fifth equal observation, review | Legacy engineering defaults on adult ICU charts. Intermittent charting and genuinely stable physiology can produce flags. A long run emits a flag at onset. | Frozen GUARD configuration |
| Jump and drift | Absolute native units/hour strictly above configured positive limit, review | Two observed points or six-point least squares with actual times. Disabled by default. No population, device or validated cutoff assigned. | VERITAS v1 experimental temporal rules |
| MAP consistency | mmHg, absolute residual above explicit experimental tolerance, review | Requires operator-established same acquisition and compatible method. The chart hour alone cannot establish that. No tolerance enabled for ordinary imported data. Approximation varies with pulse shape and heart rate. | [StatPearls, Mean Arterial Pressure, 2023](https://www.ncbi.nlm.nih.gov/books/NBK538226/) |

No rule confirms equipment failure. Other physical and physiological ranges are disabled pending measurement-specific evidence.
