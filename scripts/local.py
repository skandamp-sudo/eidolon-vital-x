"""Install and supervise the portable CPU research console."""
import hashlib
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parents[1]
BACK = ROOT / "backend"
FRONT = ROOT / "frontend"
MODEL = "hgb-fa94417d2666aacf"
MODEL_DIR = ROOT / "release-models" / MODEL
PYTHON = BACK / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
HTTP = build_opener(ProxyHandler({}))


def check_model(destination=None):
    if destination:
        destination.mkdir()
    for name, (sha, size) in json.loads((BACK / "cloud/model-files.json").read_bytes()).items():
        with (MODEL_DIR / name).open("rb") as source:
            blob = source.read(size + 1)
        if len(blob) != size or hashlib.sha256(blob).hexdigest() != sha:
            raise ValueError(f"Frozen file {name} failed verification. Restore it from the release.")
        if destination:
            (destination / name).write_bytes(blob)


def executable(name):
    path = shutil.which(name)
    if not path:
        raise ValueError(f"Install {name} and reopen the terminal.")
    return path


def setup():
    check_model()
    version = subprocess.check_output([executable("node"), "-p", "process.versions.node"], text=True)
    if int(version.split(".")[0]) != 24:
        raise ValueError("Install Node.js 24 LTS with npm, then rerun setup.")
    subprocess.run([executable("uv"), "sync", "--locked", "--no-install-project", "--python", "3.12"],
                   cwd=BACK, check=True)
    npm = executable("npm.cmd" if os.name == "nt" else "npm")
    subprocess.run([npm, "ci", "--no-audit", "--no-fund"], cwd=FRONT, check=True)
    subprocess.run([npm, "run", "build:local"], cwd=FRONT, check=True)
    print("Installed. Run start.bat (Windows) or ./start.sh (macOS/Linux).")


def port(name, default):
    value = int(os.environ.get(name, default))
    if not 1024 <= value <= 65535:
        raise ValueError(f"{name} must be between 1024 and 65535.")
    with socket.socket() as sock:
        try:
            sock.bind(("127.0.0.1", value))
        except OSError as e:
            raise ValueError(f"Port {value} is unavailable. Choose another {name}.") from e
    return value


def stop_on_signal(signum, frame):
    raise KeyboardInterrupt


def start():
    signal.signal(signal.SIGTERM, stop_on_signal)
    api, web = port("VITALX_LOCAL_API_PORT", 8000), port("VITALX_LOCAL_WEB_PORT", 4173)
    if api == web:
        raise ValueError("Choose distinct API and web ports.")
    if not (FRONT / "dist-local/index.html").is_file() or not PYTHON.is_file():
        raise ValueError("Run setup first to install dependencies and build the console.")
    with TemporaryDirectory(prefix="vitalx-model-") as private:
        check_model(Path(private) / MODEL)
        env = dict(os.environ, PYTHONPATH=str(BACK / "src"), VITALX_STUDIO_LOCAL="1",
                   VITALX_ACTIVE_MODEL=MODEL, VITALX_MODELS_DIR=private, VITALX_PORTABLE="1",
                   VITALX_LOCAL_API_PORT=str(api), OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1",
                   MKL_NUM_THREADS="1")
        env.setdefault("VITALX_DATA_DIR", str(ROOT / "artifacts" / "portable-replay"))
        jobs = []
        url = f"http://127.0.0.1:{web}"
        try:
            jobs.append(subprocess.Popen([str(PYTHON), "-m", "uvicorn", "vitalx.api.app:app",
                                         "--host", "127.0.0.1", "--port", str(api), "--no-access-log",
                                         "--no-proxy-headers"], env=env, cwd=BACK))
            jobs.append(subprocess.Popen([executable("node"), "node_modules/vite/bin/vite.js",
                                         "preview", "--host", "127.0.0.1", "--port", str(web),
                                         "--strictPort", "--outDir", "dist-local"], env=env, cwd=FRONT))
            deadline = time.monotonic() + 180
            print("Loading the verified model. The first startup may take a few minutes.", flush=True)
            while all(job.poll() is None for job in jobs):
                try:
                    with HTTP.open(f"http://127.0.0.1:{api}/api/core/model", timeout=5) as response:
                        model = json.load(response)
                    if model.get("model_id") == MODEL and model.get("calibrated"):
                        break
                except (OSError, ValueError):
                    pass
                if time.monotonic() > deadline:
                    raise ValueError("Model readiness timed out. Check the output and rerun setup.")
                time.sleep(0.25)
            if any(job.poll() is not None for job in jobs):
                raise ValueError("A service exited during startup. Check the output above.")
            with HTTP.open(url + "/api/health", timeout=5) as response:
                if json.load(response).get("status") != "ok":
                    raise ValueError("The frontend proxy failed its readiness check.")
            print(f"Ready: {url}/   API: http://127.0.0.1:{api}/docs   Stop with Ctrl+C.", flush=True)
            while all(job.poll() is None for job in jobs):
                time.sleep(0.5)
            raise ValueError("A service exited. Read its output, then restart.")
        finally:
            for job in reversed(jobs):
                if job.poll() is None:
                    job.terminate()
                try:
                    job.wait(timeout=6)
                except subprocess.TimeoutExpired:
                    job.kill()
                    job.wait()


if __name__ == "__main__":
    try:
        {"start": start, "setup": setup}[sys.argv[1]]()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit(f"VITAL-X: {exc}")
