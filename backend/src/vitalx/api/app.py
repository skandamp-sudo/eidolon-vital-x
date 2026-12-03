"""FastAPI application. Workspace routers (monitor, guard, core, lab, evidence) mount here."""

from fastapi import FastAPI

app = FastAPI(title="EIDOLON VITAL-X", version="0.0.1")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
