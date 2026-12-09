import json
import re
import tomllib
from pathlib import Path

from vitalx import __version__
from vitalx.api.app import app


def test_release_metadata_matches_authoritative_module():
    root = Path(__file__).resolve().parents[2]
    project = tomllib.loads((root / "backend/pyproject.toml").read_text())
    assert project["tool"]["hatch"]["version"]["path"] == "src/vitalx/__init__.py"
    citation = re.search(r'^version: "([^"]+)"$', (root / "CITATION.cff").read_text(), re.MULTILINE)
    assert citation and citation[1] == app.version == __version__
    for filename in ("package.json", "package-lock.json"):
        assert json.loads((root / "frontend" / filename).read_text())["version"] == __version__
