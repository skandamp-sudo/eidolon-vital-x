# Physical-unit panel v1

The legacy stress test panel V1 remains byte-identical. This alternative panel contains 34 equally weighted interventions. For HR, O2Sat, Temp, SBP, MAP and Resp the illustrative magnitudes are 3 bpm, 2 percentage points, 0.5 °C, 5 mmHg, 5 mmHg and 2 breaths/min respectively. Apply both signs as fixed biases, a drift from zero to the positive magnitude over six clock hours, removal of observed readings, and repetition of the last prior measurement at recorded observation times. Four additional scenarios explore common-source BP +5 mmHg, common-source pulse +3 bpm with saturation −2 points, lactate unit transcription and gross temperature transcription +10 °C. Missing readings remain missing. Short prefixes and sparse channels can leave an intervention with no effect. Neither saturation nor other observations are silently clipped.

PhysioNet lists Lactate as mg/dL. The transcription case converts the numeric value to mmol/L with ×0.111 and deliberately leaves the receiving schema in mg/dL. 19.8 mg/dL gives 2.1978 mmol/L. This is an interface error simulation. No assumption is made about the original device, real frequency or measurement accuracy. [PhysioNet dictionary](https://physionet.org/content/challenge-2019/1.0.0/) · [Labcorp conversion table](https://www.labcorp.com/test-menu/resources/si-unit-conversion-table)

| Standard | Verified scope | Limit on inference |
|---|---|---|
| [ISO 80601-2-61:2026](https://www.iso.org/standard/84595.html) | Pulse oximeter equipment measuring saturation and pulse rate | The record does not identify a specific oximeter, site or patient/device pairing. |
| [ISO 80601-2-56:2017](https://www.iso.org/standard/67348.html), amendment 1:2018 | Clinical thermometers and accessories | Charted temperature does not specify mode or measurement site. |
| [ISO 81060-2:2018](https://www.iso.org/standard/73339.html), amendments 1:2020 and 2:2024 | Clinical investigation of intermittent automated non-invasive sphygmomanometers | Arterial line and cuff measurements are not interchangeable. |

Catalog scopes were accessible. Full normative acceptance clauses and a matching device specification were unavailable. These magnitudes represent physically interpretable design points, not a validated normal uncertainty distribution. Comparisons to deterministic device accuracy limits are disabled. As described in [FDA performance guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/pulse-oximeters-premarket-notification-submissions-510ks-guidance-industry-and-food-and-drug), population accuracy and between-subject variation require interpretation. Neither shared-source scenario asserts PhysioNet device provenance.

Use the original 245 assessment prefixes and the frozen binary decision. Count induced and corrected decisions, label-specific denominators, width and V1 review requests. Panels have different intervention mixes; differences do not estimate real failure incidence.
