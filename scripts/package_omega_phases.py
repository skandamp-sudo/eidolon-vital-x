"""Build the Phase 2/3 companion archives from tracked partner starters and guides."""

import hashlib
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "39315f4751dbe4a7200fd657ec2860554beefefd"
CHECKS = {
    "JEEVAN": [
        "Check the utility on published challenge reference cases and on complete patient groups. Record expected and actual values. Confirm unimplemented callables cannot pass the scientific gate.",
        "Independently verify model and manifest hashes and reproduce the calibration-only report. Keep individual observations local. Report missing evidence explicitly.",
    ],
    "KAVANA": [
        "Preserve Guard's channel and hour selection, missing states and keyboard event navigation. Exercise an empty event list and a real flagged hour.",
        "Include the calibration Evidence chart selector, exact-value table, verification interval and 375 px heatmap in the independent accessibility review.",
    ],
    "NAMRATHA": [
        "Test copied histories, deterministic faults, unchanged labels and equivalence between a copied-history score and the batched final-hour score.",
        "Include streamed body limits in the local fixture suite, omitted probabilities, retry recovery and the read-only calibration replay boundary.",
    ],
}


def build(out):
    out.mkdir(parents=True, exist_ok=True)
    for member, checks in CHECKS.items():
        prefix = f"docs/collaboration/{member}/"
        tracked = subprocess.check_output(
            ["git", "ls-tree", "-r", "--name-only", SOURCE, "--", prefix],
            cwd=ROOT,
            text=True,
        ).splitlines()
        entries = {}
        for path in tracked:
            relative = path.removeprefix(prefix)
            if not relative.startswith(("PHASE-2/", "PHASE-3/")):
                continue
            content = subprocess.check_output(
                ["git", "show", f"{SOURCE}:{path}"], cwd=ROOT
            )
            name = Path(path).name
            if name in {
                "START-HERE.md",
                "TESTING.md",
                "TASK.md",
                "FILE-MANIFEST.md",
                "COMMIT-INSTRUCTIONS.md",
            }:
                phase = int(relative[6])
                guide = content.decode()
                guide = re.sub(
                    r"(?:6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd|579c6afbdae756242536b7c2be382ff9fb05bb08)",
                    SOURCE,
                    guide,
                )
                guide = re.sub(r"\br[45]\b", "r6", guide)
                guide += f"\n## Omega acceptance check\n\n{checks[phase - 2]}\n\nOpen a fresh branch from current main when the organizers open this phase. Review and commit your own work. Source checkpoint `{SOURCE}`, revision r6.\n"
                content = guide.encode()
            entries[f"{member}/{relative}"] = content
        entries[f"{member}/README.md"] = (
            f"# {member.title()} · Phase 2 and 3 supplement\n\nRevision r6. Source {SOURCE}. "
            "Keep your separate Phase 1 package. Begin with the appropriate phase's START-HERE.md. "
            "Its FILE-MANIFEST.md lists the exact destinations. Submit only your independently completed assigned files. "
            "Confirm the official window with the organizer before committing.\n"
        ).encode()
        path = out / f"VITAL-X-{member}-PHASES-2-3-r6.zip"
        if path.exists():
            with ZipFile(path) as old:
                if set(old.namelist()) != set(entries) or any(
                    old.read(k) != v for k, v in entries.items()
                ):
                    raise FileExistsError(path)
        else:
            with ZipFile(path, "x", ZIP_DEFLATED) as archive:
                for key, value in sorted(entries.items()):
                    archive.writestr(key, value)
        with ZipFile(path) as archive:
            assert archive.testzip() is None
            assert all(archive.read(k) == v and v for k, v in entries.items())
        print(path.name, len(entries), hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == "__main__":
    build(Path(sys.argv[1]))
