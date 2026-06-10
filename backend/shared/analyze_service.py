"""Core analyze pipeline: OCR + validation."""
from __future__ import annotations

import base64
import os
import time
import uuid
from typing import Any

import boto3

from app_logging import get_logger, log_event
from models import AnalysisResult, ApplicationData, OverallStatus
from textract_client import get_ocr_client
from validation import aggregate_overall_status, compare_label_to_application, compute_confidence

logger = get_logger("analyze_service")

MAX_FILE_BYTES = int(os.environ.get("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
ALLOWED_CONTENT_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "application/pdf",
}


def _s3_client():
    return boto3.client("s3")


def upload_temp_file(bucket: str, file_bytes: bytes, content_type: str) -> str:
    key = f"uploads/{uuid.uuid4().hex}"
    _s3_client().put_object(
        Bucket=bucket,
        Key=key,
        Body=file_bytes,
        ContentType=content_type,
        ServerSideEncryption="AES256",
    )
    return key


def analyze_document(
    application: ApplicationData,
    *,
    file_bytes: bytes | None = None,
    content_type: str = "image/jpeg",
    bucket: str | None = None,
    s3_key: str | None = None,
    file_name: str | None = None,
    use_temp_upload: bool = True,
) -> AnalysisResult:
    start = time.perf_counter()
    bucket_name = bucket or os.environ.get("UPLOAD_BUCKET", "")

    if file_bytes and len(file_bytes) > MAX_FILE_BYTES:
        raise ValueError(f"File exceeds maximum size of {MAX_FILE_BYTES} bytes")

    if content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError(f"Unsupported content type: {content_type}")

    temp_key = s3_key
    if file_bytes and use_temp_upload and bucket_name:
        temp_key = upload_temp_file(bucket_name, file_bytes, content_type)

    ocr = get_ocr_client()
    if temp_key and bucket_name:
        extracted_text = ocr.extract_text(bucket=bucket_name, key=temp_key, document_bytes=None)
    elif file_bytes:
        extracted_text = ocr.extract_text(bucket=None, key=None, document_bytes=file_bytes)
    else:
        raise ValueError("No document provided for analysis")

    field_checks, issues, gov = compare_label_to_application(application, extracted_text)
    overall = aggregate_overall_status(field_checks, issues)
    confidence = compute_confidence(field_checks)
    elapsed_ms = int((time.perf_counter() - start) * 1000)

    log_event(
        logger,
        "analyze_complete",
        overallStatus=overall.value,
        confidence=confidence,
        processingTimeMs=elapsed_ms,
        fileName=file_name,
    )

    return AnalysisResult(
        overall_status=overall,
        confidence=confidence,
        processing_time_ms=elapsed_ms,
        extracted_text=extracted_text,
        checks=field_checks,
        issues=issues,
        government_warning=gov,
        file_name=file_name,
    )


def decode_base64_file(data: str) -> bytes:
    if "," in data:
        data = data.split(",", 1)[1]
    return base64.b64decode(data)
