"""API Gateway response helpers."""
from __future__ import annotations

import json
from typing import Any


def _cors_headers(origin: str | None = None) -> dict[str, str]:
    allowed = origin or "*"
    return {
        "Access-Control-Allow-Origin": allowed,
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Content-Type": "application/json",
    }


def success(body: dict[str, Any], status_code: int = 200, origin: str | None = None) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": _cors_headers(origin),
        "body": json.dumps(body),
    }


def error(
    message: str,
    *,
    status_code: int = 400,
    code: str = "BAD_REQUEST",
    origin: str | None = None,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {"error": code, "message": message}
    if details:
        payload["details"] = details
    return success(payload, status_code=status_code, origin=origin)
