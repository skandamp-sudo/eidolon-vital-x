# Prior art and research question

Does measurement-specific perturbation add useful information to a threshold-distance review policy at a fixed workload, and can a user identify which observations are sufficient to change a frozen alert?

| Work | What it establishes | What VERITAS tests |
|---|---|---|
| [COMPOSER, Shashikumar et al., 2021](https://www.nature.com/articles/s41746-021-00504-6) | A sepsis prediction system can return an indeterminate result for unfamiliar inputs. | A frozen HGB can be examined with interventions on named inputs. This study does not compare clinical performance to COMPOSER. |
| [SepsisLab, 2024](https://pubmed.ncbi.nlm.nih.gov/39399376/) | Sepsis uncertainty and active sensing have been investigated together. | Changing an existing measurement differs from recommending an informative new test. The present study has no measured value-of-information endpoint. |
| [Selective classification, Geifman and El-Yaniv, 2017](https://arxiv.org/abs/1705.08500) and [SelectiveNet, 2019](https://proceedings.mlr.press/v97/geifman19a.html) | Coverage and error on retained predictions are established evaluation concepts. | Matched burden, error capture and persistent error are separate quantities. The frozen HGB has no learned reject head. |
| [Wachter, Mittelstadt and Russell](https://arxiv.org/abs/1711.00399) | Counterfactual conditions can explain an automated decision without a causal intervention claim. | A deterministic witnessed offset changes a model alert; changing a measurement cannot be interpreted as treating a patient. |
| [Chen et al., NeurIPS 2019](https://papers.neurips.cc/paper_files/paper/2019/hash/cd9508fdaa5c1390e9cc329001cf1459-Abstract.html) | Formal decision-tree robustness verification targets bounds or exact minimum changes. | Finite sampling through preprocessing, a tree ensemble and isotonic calibration gives a witness and leaves intervals unresolved. |
| [JCGM 101:2008](https://www.bipm.org/documents/20126/2071204/JCGM_101_2008_E.pdf/325dcaad-c15a-407c-1105-8b7f322d651c) | Propagation of measurement uncertainty requires assumptions about input distributions and dependence. | The panel varies values in physical units. Its frequencies and distributions have no empirical device interpretation. |
| [PhysioNet ICU alarm challenge, 2015](https://archive.physionet.org/challenge/2015/) | Clinical alarm artifacts can be studied against annotated multimodal waveforms. | Hourly tabular rows lack aligned waveforms and confirmed artifacts. Silent model sensitivity is measurable; artifact diagnosis remains unresolved. |
| [PhysioNet sepsis challenge, 2019](https://physionet.org/content/challenge-2019/1.0.0/) | An hourly early-warning task with shifted labels and challenge-specific utility provides the benchmark. | The study quantifies the cost of reviewing changes on a frozen alert surface. It cannot establish patient outcome benefit. |

The defensible contribution here is a reproducible, narrowly bounded comparison with a negative primary finding, an interpretable secondary effect and an executable physical-unit witness. This targeted review does not establish global novelty or superiority to these systems.
