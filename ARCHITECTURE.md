# Local research architecture

![VITAL-X evaluation and demonstration paths](docs/design/omega-architecture.svg)

The demonstration uses a loopback frontend and API, a pinned calibrated model, and the prepared calibration-only replay sample. The Lab scores independently corrupted copies of each history. The Evidence workspace includes a recorded aggregate calibration artifact built offline. A displayed figure remains a recorded result when the application is running live. Public presentation assets exclude patient rows and individual historical predictions.

[Service and module reference](docs/ARCHITECTURE.md) · [Reproduction steps](REPRODUCIBILITY.md)

![One baseline and 36 separately scored fault histories](docs/design/omega-fault-panel.svg)
