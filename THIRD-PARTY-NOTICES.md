# Rights and attribution

## Project source and artwork

Team EIDOLON created the application and scientific investigation. Git history and the [contribution audit](docs/collaboration/OMEGA-STATUS.md) record individual contributions. The anatomy meshes, shaders and fallback illustrations have first-party provenance. [Atlas provenance](docs/design/genesis/README.md)

The repository has no project-wide open-source license. Publication makes the source inspectable and does not by itself grant general redistribution, modification or commercial-use rights. The owner has authorized public distribution of the exact project-trained HGB, metadata and frozen policy shipped with this release. This authorization does not select a source license or grant broader downstream relicensing rights.

**Options for owner review.** MIT offers permissive reuse with retention of its copyright and permission notices. Apache-2.0 adds an explicit patent grant and conditions around notices and changes. Confirm contributor rights and the intended scope for code, artwork and model before adding license text. [MIT](https://opensource.org/license/mit) · [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)

## Model and dataset

The frozen model is a learned product of the public training data from the PhysioNet/CinC 2019 Challenge. Attribute Matthew A. Reyna, Chris S. Josef and fellow challenge investigators, PhysioNet and the source hospitals when presenting results. The source project lists CC BY 4.0; the accompanying LICENSE.txt identifies the Open Database License. This work uses the PhysioNet/CinC Challenge 2019 database, made available under ODbL. The model contains the fitted estimator, calibration and operating policy. Raw clinical records and per-patient evaluation outputs are excluded from the distribution. The owner’s distribution authorization covers only the exact files matching the release manifest.

Sources: [PhysioNet dataset and citation](https://physionet.org/content/challenge-2019/1.0.0/) · [distributed license](https://physionet.org/files/challenge-2019/1.0.0/LICENSE.txt) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Software and scoring

Python dependencies include scikit-learn, NumPy, pandas and SciPy (BSD-family licenses), FastAPI (MIT), Uvicorn (BSD) and their dependencies. Frontend dependencies include React, Vite, Tailwind CSS (MIT) and TypeScript (Apache-2.0). Setup obtains these independently from their registries. Consult the individual distributions for license texts and any bundled native-library notices; the project’s license decision cannot replace them. Exact dependency resolutions and digests are in [uv.lock](backend/uv.lock) and [package-lock.json](frontend/package-lock.json).

The utility implementation was compared with the [official PhysioNet reference scorer](https://github.com/physionetchallenges/evaluation-2019/blob/467c49b514542be7a4a0bafe40fa2c3b064dda2e/evaluate_sepsis_score.py). The release reports published aggregate outcomes. Please cite the dataset and software separately.
