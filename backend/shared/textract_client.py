"""AWS Textract OCR abstraction."""
from __future__ import annotations

import os
import time
from typing import Any, Protocol

import boto3
from botocore.exceptions import BotoCoreError, ClientError


class OcrClient(Protocol):
    def extract_text(self, *, bucket: str | None, key: str | None, document_bytes: bytes | None) -> str:
        ...


class TextractOcrClient:
    """Wraps Textract DetectDocumentText for replaceable OCR integration."""

    def __init__(self, client: Any | None = None) -> None:
        self._client = client or boto3.client("textract")

    def extract_text(
        self,
        *,
        bucket: str | None = None,
        key: str | None = None,
        document_bytes: bytes | None = None,
    ) -> str:
        start = time.perf_counter()
        try:
            if bucket and key:
                response = self._client.detect_document_text(
                    Document={"S3Object": {"Bucket": bucket, "Name": key}}
                )
            elif document_bytes:
                response = self._client.detect_document_text(Document={"Bytes": document_bytes})
            else:
                raise ValueError("Either S3 location or document bytes required for Textract")

            lines: list[str] = []
            for block in response.get("Blocks", []):
                if block.get("BlockType") == "LINE" and block.get("Text"):
                    lines.append(block["Text"])
            text = "\n".join(lines)
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            return text
        except (ClientError, BotoCoreError) as exc:
            raise RuntimeError(f"Textract OCR failed: {exc}") from exc


class MockOcrClient:
    """Local/dev OCR stub when TEXTRACT_MOCK=1."""

    def extract_text(
        self,
        *,
        bucket: str | None = None,
        key: str | None = None,
        document_bytes: bytes | None = None,
    ) -> str:
        if document_bytes:
            try:
                return document_bytes.decode("utf-8")
            except UnicodeDecodeError:
                pass
        return os.environ.get("MOCK_OCR_TEXT", "")


def get_ocr_client() -> OcrClient:
    if os.environ.get("TEXTRACT_MOCK", "").strip() in ("1", "true", "yes"):
        return MockOcrClient()
    return TextractOcrClient()
