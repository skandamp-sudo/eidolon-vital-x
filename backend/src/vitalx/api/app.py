"""FastAPI application. Workspace routers (monitor, guard, core, lab, evidence) mount here.

Run on localhost only:  uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1
"""

from fastapi import FastAPI

from vitalx.api import dataset, predict, security, workspace

# Interactive docs are useful locally; disable them for any shared deployment.
app = FastAPI(title="EIDOLON VITAL-X", version="0.0.1")
security.install(app)
app.include_router(dataset.router)
app.include_router(predict.router)
app.include_router(workspace.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
