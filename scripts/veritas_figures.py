"""Render aggregate-only research figures using optional system gnuplot."""

import json
import subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "artifacts/veritas"


def chart(filename, setup, data, plot):
    # All chart labels are fixed here. Only numeric fields enter the inline dataset.
    rows = "\n".join(
        " ".join(str(float(v)) if v is not None else "NaN" for v in row) for row in data
    )
    code = f"""set terminal svg size 760,430 font 'Arial,13' background rgb 'white'
set output '{filename}.svg'
set grid back lc rgb '#dddddd'
set border 3
set tics nomirror
{setup}
$rows << EOD
{rows}
EOD
plot {plot}
"""
    subprocess.run(["gnuplot"], input=code, text=True, check=True, cwd=OUT)
    svg = OUT / (filename + ".svg")
    svg.write_text(
        "\n".join(line.rstrip() for line in svg.read_text().splitlines()).rstrip()
        + "\n"
    )


def main():
    p = json.loads((OUT / "BASELINE-COMPARISON.json").read_text())["policies"]
    for metric, name, label in [
        ("retained_error", "error-coverage", "Error among retained fault decisions"),
        ("capture", "capture-coverage", "Fraction of newly induced errors flagged"),
    ]:
        order = ["band", "ranked", "random"]
        data = [
            [
                p[f"band_{b}"]["coverage"]["point"],
                *[p[f"{o}_{b}"][metric]["point"] for o in order],
            ]
            for b in range(0, 101, 10)
        ]
        details = (
            "set xrange [0:1]; set yrange [0:1]; set xlabel 'Automatic coverage'; set ylabel '"
            + label
            + "'"
        )
        plot = ", ".join(
            f"$rows u 1:{i + 2} w linespoints lw 2 title '{o}'"
            for i, o in enumerate(order)
        )
        chart(name, details, data, plot)
    r = json.loads((OUT / "CALIBRATION-ANALYSIS.json").read_text())
    chart(
        "reliability",
        "set xrange [0:1]; set yrange [0:1]; set xlabel 'Mean predicted probability'; "
        "set ylabel 'Observed label fraction'; set key top left",
        [(b["mean_predicted"], b["observed"]) for b in r["bins"] if b["n"]],
        "x lc rgb '#aaaaaa' title 'Identity', $rows u 1:2 w points pt 7 ps 1.5 title 'Occupied bins'",
    )


if __name__ == "__main__":
    main()
