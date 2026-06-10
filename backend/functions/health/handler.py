"""GET /health"""
from __future__ import annotations

import os

from response import success


def handler(event, context):
    origin = _origin(event)
    return success(
        {
            "status": "ok",
            "service": "treasury-label-verification",
            "environment": os.environ.get("ENVIRONMENT", "dev"),
        },
        origin=origin,
    )


def _origin(event) -> str | None:
    headers = event.get("headers") or {}
    return headers.get("origin") or headers.get("Origin")
