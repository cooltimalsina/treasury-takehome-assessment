"""Domain models for label verification."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Literal, Optional


class FieldStatus(str, Enum):
    PASS = "PASS"
    NEEDS_REVIEW = "NEEDS_REVIEW"
    FAIL = "FAIL"


class OverallStatus(str, Enum):
    PASS = "PASS"
    NEEDS_REVIEW = "NEEDS_REVIEW"
    FAIL = "FAIL"


class IssueSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


BeverageType = Literal["Beer", "Wine", "Distilled Spirits", "Other"]


@dataclass
class ApplicationData:
    brand_name: str
    class_type: str
    alcohol_content: str
    net_contents: str
    bottler_producer: str
    country_of_origin: str
    beverage_type: BeverageType

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "ApplicationData":
        return cls(
            brand_name=str(data.get("brandName", data.get("brand_name", ""))).strip(),
            class_type=str(data.get("classType", data.get("class_type", ""))).strip(),
            alcohol_content=str(
                data.get("alcoholContent", data.get("alcohol_content", ""))
            ).strip(),
            net_contents=str(data.get("netContents", data.get("net_contents", ""))).strip(),
            bottler_producer=str(
                data.get("bottlerProducer", data.get("bottler_producer", ""))
            ).strip(),
            country_of_origin=str(
                data.get("countryOfOrigin", data.get("country_of_origin", ""))
            ).strip(),
            beverage_type=data.get("beverageType", data.get("beverage_type", "Other")),  # type: ignore[arg-type]
        )


@dataclass
class FieldCheck:
    field: str
    submitted_value: str
    extracted_value: str
    status: FieldStatus
    confidence: float
    notes: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "field": self.field,
            "submittedValue": self.submitted_value,
            "extractedValue": self.extracted_value,
            "status": self.status.value,
            "confidence": round(self.confidence, 4),
            "notes": self.notes,
        }


@dataclass
class Issue:
    severity: IssueSeverity
    field: str
    message: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "severity": self.severity.value,
            "field": self.field,
            "message": self.message,
        }


@dataclass
class GovernmentWarningCheck:
    present: bool
    prefix_uppercase: bool
    text_exact: bool
    extracted_snippet: str = ""
    notes: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "present": self.present,
            "prefixUppercase": self.prefix_uppercase,
            "textExact": self.text_exact,
            "extractedSnippet": self.extracted_snippet,
            "notes": self.notes,
        }


@dataclass
class AnalysisResult:
    overall_status: OverallStatus
    confidence: float
    processing_time_ms: int
    extracted_text: str
    checks: list[FieldCheck] = field(default_factory=list)
    issues: list[Issue] = field(default_factory=list)
    government_warning: Optional[GovernmentWarningCheck] = None
    file_name: Optional[str] = None

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "overallStatus": self.overall_status.value,
            "confidence": round(self.confidence, 4),
            "processingTimeMs": self.processing_time_ms,
            "extractedText": self.extracted_text,
            "checks": [c.to_dict() for c in self.checks],
            "issues": [i.to_dict() for i in self.issues],
        }
        if self.government_warning:
            payload["governmentWarning"] = self.government_warning.to_dict()
        if self.file_name:
            payload["fileName"] = self.file_name
        return payload
