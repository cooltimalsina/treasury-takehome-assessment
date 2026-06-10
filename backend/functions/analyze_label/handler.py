"""POST /analyze-label"""
from __future__ import annotations

import json
import re
from email import policy
from email.parser import BytesParser

from analyze_service import analyze_document, decode_base64_file
from app_logging import get_logger, log_event
from models import ApplicationData
from response import error, success

logger = get_logger("analyze_label")

MAX_FILE_BYTES = 10 * 1024 * 1024


def handler(event, context):
    origin = _origin(event)
    try:
        application, file_bytes, content_type, file_name = _parse_request(event)
        if not file_bytes:
            return error("Label image file is required", status_code=400, origin=origin)
        if len(file_bytes) > MAX_FILE_BYTES:
            return error("File too large (max 10MB)", status_code=413, origin=origin)

        result = analyze_document(
            application,
            file_bytes=file_bytes,
            content_type=content_type,
            file_name=file_name,
        )
        return success(result.to_dict(), origin=origin)
    except ValueError as exc:
        return error(str(exc), status_code=400, origin=origin)
    except Exception as exc:
        log_event(logger, "analyze_label_error", error=str(exc))
        return error("Failed to analyze label", status_code=500, code="INTERNAL_ERROR", origin=origin)


def _origin(event) -> str | None:
    headers = event.get("headers") or {}
    return headers.get("origin") or headers.get("Origin")


def _parse_request(event):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    content_type_header = headers.get("content-type", "")

    if "multipart/form-data" in content_type_header and event.get("isBase64Encoded"):
        body = event.get("body") or b""
        if isinstance(body, str):
            body = body.encode("utf-8", errors="ignore")
        return _parse_multipart(body, content_type_header)

    if event.get("isBase64Encoded") and event.get("body"):
        raw = event["body"]
        if isinstance(raw, str):
            raw = raw.encode("utf-8")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {}
    else:
        payload = json.loads(event.get("body") or "{}")

    application = ApplicationData.from_dict(payload.get("application", payload))
    file_data = payload.get("fileBase64") or payload.get("file")
    file_name = payload.get("fileName", "upload.jpg")
    mime = payload.get("contentType", "image/jpeg")
    file_bytes = decode_base64_file(file_data) if file_data else None
    return application, file_bytes, mime, file_name


def _parse_multipart(body: bytes, content_type: str):
    msg = BytesParser(policy=policy.default).parsebytes(
        f"Content-Type: {content_type}\r\n\r\n".encode() + body
    )
    fields: dict[str, str] = {}
    file_bytes = None
    file_name = "upload.jpg"
    mime = "image/jpeg"

    if msg.is_multipart():
        for part in msg.iter_parts():
            name = part.get_param("name", header="content-disposition")
            if not name:
                continue
            if part.get_filename():
                file_bytes = part.get_payload(decode=True)
                file_name = part.get_filename() or file_name
                mime = part.get_content_type()
            else:
                payload = part.get_payload(decode=True)
                fields[name] = (payload or b"").decode("utf-8", errors="ignore")

    application = ApplicationData.from_dict(
        {
            "brandName": fields.get("brandName", ""),
            "classType": fields.get("classType", ""),
            "alcoholContent": fields.get("alcoholContent", ""),
            "netContents": fields.get("netContents", ""),
            "bottlerProducer": fields.get("bottlerProducer", ""),
            "countryOfOrigin": fields.get("countryOfOrigin", ""),
            "beverageType": fields.get("beverageType", "Other"),
        }
    )
    return application, file_bytes, mime, file_name
