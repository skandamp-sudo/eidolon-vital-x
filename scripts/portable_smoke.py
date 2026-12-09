"""Exercise the running portable console using the standard library and synthetic inputs."""
import json
import os
import time
from urllib.request import ProxyHandler, Request, build_opener

base = f"http://127.0.0.1:{int(os.environ.get('VITALX_LOCAL_WEB_PORT', 4173))}"
http = build_opener(ProxyHandler({}))
model = "hgb-fa94417d2666aacf"


def api(route, body=None):
    request = Request(base + "/api/" + route, data=json.dumps(body).encode() if body else None,
                      headers={"Content-Type": "application/json"})
    with http.open(request, timeout=15) as response:
        return json.load(response)


def main():
    deadline = time.monotonic() + 200
    while True:
        try:
            assert api("core/model")["model_id"] == model
            break
        except OSError:
            if time.monotonic() > deadline:
                raise
            time.sleep(0.5)
    with http.open(base, timeout=5) as response:
        assert b'id="root"' in response.read()
    patients = api("monitor/patients")
    assert {p["patient_ref"] for p in patients["synthetic"]} == {"SYN-001", "SYN-002"}
    args = {"model_id": model, "patient_ref": "SYN-002", "hour": 48}
    panels = api("lab/scenarios?hour=48")["scenarios"]
    tests = [{k: s[k] for k in ("measurement", "kind", "params")} for s in panels]
    run = api("lab/stability", {**args, "scenarios": tests})
    scores = run["scenario_risks"]
    assert len(scores) == 36 and run["baseline_risk"] == 0.03707
    assert scores["Temp:scale(factor=0.85,start_hour=43)"] == 0.01113
    assert api("evidence/summary")["test_evaluation"] == "complete"
    assert api("dataset/summary")["ingestion"]["usable_patients"] == 40336
    fields = api("studio/schema")["synthetic_header"]
    row = ["1", "82"] + [""] * (len(fields)-3) + ["1"]
    draft = {"synthetic_csv": ",".join(fields) + "\n" + ",".join(row) + "\n"}
    assert api("studio/preview", draft)["hours"] == 1
    generated = api("studio/process", draft)
    assert generated["calibrated"] and 0 <= generated["risk"] <= 1
    ref = generated["patient_ref"]
    assert api(f"monitor/timeline?model_id={model}&patient_ref={ref}")["source"] == "synthetic"
    print("PASS: real HGB, two synthetic stays, 36 faults, 3.707% to 1.113%, Evidence and Studio.")


if __name__ == "__main__":
    main()
