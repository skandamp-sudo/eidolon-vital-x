"""Baseline HTTP hardening applied to every response.

* CORS: only origins listed in VITALX_ALLOWED_ORIGINS (comma-separated); default is the
  local Vite dev server. No wildcard, no credentials.
* Request bodies above MAX_BODY_BYTES are rejected with 413 before reaching a route.
* Security headers, including a CSP compatible with the built React app.
* Unhandled exceptions return a generic 500 body; details go to the server log only.

These are defence-in-depth measures, not a security guarantee.
"""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response
from starlette.types import ASGIApp, Message, Receive, Scope, Send

log = logging.getLogger("vitalx.api")

DEFAULT_ORIGINS = ("http://127.0.0.1:5173", "http://localhost:5173")
MAX_BODY_BYTES = 64 * 1024

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cache-Control": "no-store",
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data:; connect-src 'self'; object-src 'none'; "
        "base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
    ),
}


def allowed_origins() -> list[str]:
    raw = os.environ.get("VITALX_ALLOWED_ORIGINS")
    origins = [o.strip() for o in raw.split(",")] if raw else list(DEFAULT_ORIGINS)
    return [o for o in origins if o and o != "*"]


class _BodyLimit:
    """Count bytes as consumed, including chunked requests without a declared length."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        size = 0

        async def bounded_receive() -> Message:
            nonlocal size
            message = await receive()
            size += len(message.get("body", b""))
            if size > MAX_BODY_BYTES:
                raise HTTPException(413, "request body too large")
            return message

        await self.app(scope, bounded_receive, send)


class _Hardening(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        length = request.headers.get("content-length")
        if length is not None and (not length.isascii() or not length.isdecimal()
                                   or len(length) > 20 or int(length) > MAX_BODY_BYTES):
            response: Response = JSONResponse({"detail": "request body too large"}, 413)
        else:
            try:
                response = await call_next(request)
            except Exception:
                log.exception("unhandled error on %s %s", request.method, request.url.path)
                response = JSONResponse({"detail": "internal server error"}, 500)
        for k, v in SECURITY_HEADERS.items():
            response.headers.setdefault(k, v)
        return response


def install(app: FastAPI) -> None:
    app.add_middleware(_BodyLimit)
    app.add_middleware(_Hardening)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins(),
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        allow_credentials=False,
    )
