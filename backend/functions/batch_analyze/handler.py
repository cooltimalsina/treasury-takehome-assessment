"""POST /batch-analyze — sequential prototype; production would use SQS."""
from __future__ import annotations

import json

from analyze_service import analyze_document, decode_base64_file
from app_logging import get_logger, log_event
from models import ApplicationData
from response import error, success

logger = get_logger("batch_analyze")


def handler(event, context):
    origin = _origin(event)
    try:
        payload = json.loads(event.get("body") or "{}")
        application = ApplicationData.from_dict(payload.get("application", payload))
        items = payload.get("files") or payload.get("labels") or []
        if not items:
            return error("At least one label file is required", status_code=400, origin=origin)
        if len(items) > 20:
            return error("Batch limited to 20 files in prototype", status_code=400, origin=origin)

        results = []
        for item in items:
            file_data = item.get("fileBase64") or item.get("file")
            file_name = item.get("fileName", "label.jpg")
            mime = item.get("contentType", "image/jpeg")
            if not file_data:
                results.append(
                    {
                        "fileName": file_name,
                        "overallStatus": "FAIL",
                        "confidence": 0,
                        "mainIssues": ["Missing file data"],
                        "result": None,
                    }
                )
                continue
            file_bytes = decode_base64_file(file_data)
            result = analyze_document(
                application,
                file_bytes=file_bytes,
                content_type=mime,
                file_name=file_name,
            )
            main_issues = [i.message for i in result.issues[:3]]
            results.append(
                {
                    "fileName": file_name,
                    "overallStatus": result.overall_status.value,
                    "confidence": result.confidence,
                    "mainIssues": main_issues,
                    "result": result.to_dict(),
                }
            )

        summary = {
            "total": len(results),
            "pass": sum(1 for r in results if r["overallStatus"] == "PASS"),
            "needsReview": sum(1 for r in results if r["overallStatus"] == "NEEDS_REVIEW"),
            "fail": sum(1 for r in results if r["overallStatus"] == "FAIL"),
        }
        log_event(logger, "batch_complete", **summary)
        return success({"summary": summary, "results": results}, origin=origin)
    except ValueError as exc:
        return error(str(exc), status_code=400, origin=origin)
    except Exception as exc:
        log_event(logger, "batch_error", error=str(exc))
        return error("Batch analysis failed", status_code=500, code="INTERNAL_ERROR", origin=origin)


def _origin(event) -> str | None:
    headers = event.get("headers") or {}
    return headers.get("origin") or headers.get("Origin")
