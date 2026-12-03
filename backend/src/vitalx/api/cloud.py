"""Restricted single-worker serving entry point. The local API remains a separate app."""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import secrets
from collections import deque
from collections.abc import AsyncIterator, Callable
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic
from typing import Any

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from vitalx.api import predict, security, workspace
from vitalx.api.schemas import PerturbRequest, StabilityRequest
from vitalx.lab.synthetic import CASES

MODEL = "hgb-fa94417d2666aacf"
BUNDLE = Path(__file__).resolve().parents[3] / "cloud"
KEY = re.compile(r"[A-Za-z0-9_-]{43,128}")
LIMIT = 120
WORKERS = 2
DEADLINE = 15


def verified_copy(source: Path, destination: Path) -> None:
    """Copy only pinned bytes into a process-private snapshot before deserializing."""
    pins = json.loads((BUNDLE / "model-files.json").read_text())
    target = destination / MODEL
    target.mkdir()
    for name in ("model.joblib", "metadata.json", "policy.json"):
        digest, size = pins[name]
        with (source / MODEL / name).open("rb") as handle:
            data = handle.read(size + 1)
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("frozen artifact mismatch")
        (target / name).write_bytes(data)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    secret = os.environ.get("VITALX_RELAY_SECRET", "")
    judges = os.environ.get("VITALX_JUDGE_SHA256", "").split(",")
    if (
        not KEY.fullmatch(secret)
        or not 1 <= len(judges) <= 16
        or any(not re.fullmatch(r"[0-9a-f]{64}", item) for item in judges)
    ):
        raise RuntimeError("Configure service and judge credentials before startup")
    if os.environ.get("VITALX_ACTIVE_MODEL") != MODEL:
        raise RuntimeError("Unexpected cloud model")
    app.state.secret = secret
    app.state.quotas = {item: deque() for item in judges}
    app.state.inflight = 0
    app.state.jobs = 0
    aggregates = (BUNDLE / "aggregates.json").read_bytes()
    if hashlib.sha256(aggregates).hexdigest() != "8c2178ecc0d67bff2cbc1251c840a76def64fbcbf2bf18e82a50eedfd82a6fcb":
        raise RuntimeError("Published aggregate bundle mismatch")
    app.state.aggregates = json.loads(aggregates)
    source = Path(os.environ["VITALX_PRIVATE_MODELS_DIR"])
    with TemporaryDirectory() as tmp, ThreadPoolExecutor(max_workers=WORKERS) as pool:
        private = Path(tmp)
        verified_copy(source, private)
        previous = os.environ.get("VITALX_MODELS_DIR")
        os.environ["VITALX_MODELS_DIR"] = tmp
        try:
            predict._model.cache_clear()
            if not predict.active_model()["calibrated"]:
                raise RuntimeError("Frozen calibrated model required")
            app.state.pool = pool
            yield
        finally:
            predict._model.cache_clear()
            if previous is None:
                os.environ.pop("VITALX_MODELS_DIR", None)
            else:
                os.environ["VITALX_MODELS_DIR"] = previous


app = FastAPI(
    lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None, redirect_slashes=False
)


def error(status: int, message: str) -> JSONResponse:
    return JSONResponse({"detail": message}, status, headers=security.SECURITY_HEADERS)


class Access(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if request.method == "GET" and request.url.path in {"/healthz", "/readyz"}:
            return JSONResponse({"status": "ok"}, headers=security.SECURITY_HEADERS)
        state = request.app.state
        relay = request.headers.get("x-vitalx-relay", "")
        auth = request.headers.get("authorization", "")
        if not KEY.fullmatch(relay) or not secrets.compare_digest(relay, state.secret):
            return error(401, "Access required")
        token = auth.removeprefix("Bearer ")
        if auth == token or not KEY.fullmatch(token):
            return error(401, "Access required")
        bucket = state.quotas.get(hashlib.sha256(token.encode("ascii")).hexdigest())
        if bucket is None:
            return error(401, "Access required")
        now = monotonic()
        while bucket and bucket[0] <= now - 60:
            bucket.popleft()
        if len(bucket) >= LIMIT or state.inflight >= 12:
            return error(429, "Retry later")
        bucket.append(now)
        state.inflight += 1
        try:
            return await asyncio.wait_for(call_next(request), timeout=DEADLINE + 2)
        except TimeoutError:
            return error(504, "Request timed out")
        finally:
            state.inflight -= 1


# Same-origin server relay only. No browser CORS exemptions.
app.add_middleware(security._BodyLimit)
app.add_middleware(security._Hardening)
app.add_middleware(Access)


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: RequestValidationError) -> JSONResponse:
    return error(422, "Invalid research request")


async def score(fn: Callable[..., Any], *args: Any) -> Any:
    state = app.state
    if state.jobs >= WORKERS:
        raise HTTPException(429, "Inference busy")
    state.jobs += 1
    job = asyncio.get_running_loop().run_in_executor(state.pool, fn, *args)

    def finished(future: asyncio.Future[Any]) -> None:
        state.jobs -= 1
        if not future.cancelled():
            future.exception()

    job.add_done_callback(finished)
    try:
        # A disconnected or timed-out caller cannot release a slot still doing model work.
        return await asyncio.wait_for(asyncio.shield(job), DEADLINE)
    except TimeoutError:
        raise HTTPException(504, "Inference timed out") from None


def check_case(model: str, ref: str, hour: int = 1) -> None:
    if model != MODEL or ref not in CASES:
        raise HTTPException(404, "Unknown research case")
    if not 1 <= hour <= CASES[ref].hours:
        raise HTTPException(422, "Hour outside synthetic case")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.get("/api/core/model")(predict.active_model)
app.get("/api/guard/config")(workspace.guard_config)


@app.get("/api/evidence/summary")
def evidence() -> dict[str, Any]:
    return app.state.aggregates["evidence"]


@app.get("/api/dataset/summary")
def dataset() -> dict[str, Any]:
    return app.state.aggregates["dataset"]


@app.get("/api/monitor/patients")
def patients() -> dict[str, Any]:
    return {
        "synthetic": [
            {
                "patient_ref": c.ref,
                "source": "synthetic",
                "title": c.title,
                "description": c.description,
                "hours": c.hours,
            }
            for c in CASES.values()
        ],
        "historical": [],
        "note": "Synthetic research demonstration. No clinical diagnosis.",
    }


@app.get("/api/monitor/timeline")
async def timeline(model_id: str, patient_ref: str) -> Any:
    check_case(model_id, patient_ref)
    return await score(predict.timeline, model_id, patient_ref)


@app.get("/api/lab/scenarios")
def scenarios(hour: int = Query(ge=1, le=48)) -> dict[str, Any]:
    return predict.scenarios(hour)


@app.post("/api/lab/perturb")
async def perturb(req: PerturbRequest) -> Any:
    check_case(req.model_id, req.patient_ref, req.hour)
    return await score(predict.perturb, req)


@app.post("/api/lab/stability")
async def stability(req: StabilityRequest) -> Any:
    check_case(req.model_id, req.patient_ref, req.hour)
    if req.threshold is not None or len(req.scenarios) > 36:
        raise HTTPException(422, "Use the frozen threshold and at most 36 scenarios")
    return await score(predict.stability, req)
