"""FastAPI application. Workspace routers (monitor, guard, core, lab, evidence) mount here.

Run on localhost only:  uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1
"""

import os
from threading import BoundedSemaphore
from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from starlette.middleware.base import RequestResponseEndpoint
from starlette.responses import JSONResponse, Response

from vitalx import __version__
from vitalx.api import dataset, predict, security, studio, workspace

# Interactive docs are useful locally; disable them for any shared deployment.
app = FastAPI(title="EIDOLON VITAL-X", version=__version__)
if os.getenv("VITALX_STUDIO_LOCAL") == "1":
    from vitalx.api import research

    app.include_router(research.router)
    app.include_router(studio.router)
    slots = BoundedSemaphore(2)
    loopback = {"localhost", "127.0.0.1", "::1"}

    @app.middleware("http")
    async def studio_boundary(request: Request, call_next: RequestResponseEndpoint) -> Response:
        # Guard all routes because shared replay and Lab resolve studio references too.
        origin = request.headers.get("origin")
        try:
            host = request.url.hostname
            local_origin = not origin or urlsplit(origin).hostname in loopback
        except ValueError:
            host, local_origin = None, False
        if (not request.client or request.client.host not in loopback
                or host not in loopback or not local_origin
                or request.headers.get("sec-fetch-site") == "cross-site"):
            return JSONResponse({"detail": "Loopback access required"}, 403)
        if request.method == "POST" and request.headers.get("content-type", "").split(";")[0] != "application/json":
            return JSONResponse({"detail": "JSON required"}, 415)
        if request.url.path not in {"/api/studio/library", "/api/studio/preview", "/api/studio/process",
                                     "/api/monitor/timeline", "/api/lab/perturb", "/api/lab/stability",
                                     "/api/core/predict", "/api/lab/flip", "/api/lab/physical",
                                     "/api/guard/research"}:
            return await call_next(request)
        if not slots.acquire(blocking=False):
            return JSONResponse({"detail": "Studio is busy. Retry shortly."}, 429)
        try:
            return await call_next(request)
        finally:
            slots.release()

security.install(app)
app.include_router(dataset.router)
app.include_router(predict.router)
app.include_router(workspace.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
