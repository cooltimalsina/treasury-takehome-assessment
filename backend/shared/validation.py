"""Label validation and comparison logic."""
from __future__ import annotations

import re
from difflib import SequenceMatcher

from models import (
    ApplicationData,
    FieldCheck,
    FieldStatus,
    GovernmentWarningCheck,
    Issue,
    IssueSeverity,
    OverallStatus,
)
from normalization import (
    extract_abv_candidates,
    extract_net_content_candidates,
    normalize_abv,
    normalize_brand_name,
    normalize_net_contents,
    normalize_text,
)

# Federal TTB-style warning (distilled spirits / general prototype text)
REQUIRED_WARNING_PREFIX = "GOVERNMENT WARNING:"
REQUIRED_WARNING_BODY = (
    "(1) According to the Surgeon General, women should not drink alcoholic beverages "
    "during pregnancy because of the risk of birth defects. "
    "(2) Consumption of alcoholic beverages impairs your ability to drive a car or "
    "operate machinery, and may cause health problems."
)
REQUIRED_WARNING_FULL = f"{REQUIRED_WARNING_PREFIX} {REQUIRED_WARNING_BODY}"


def _similarity(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    return SequenceMatcher(None, a, b).ratio()


def validate_government_warning(text: str) -> GovernmentWarningCheck:
    """Strict government warning validation."""
    if not text or not text.strip():
        return GovernmentWarningCheck(
            present=False,
            prefix_uppercase=False,
            text_exact=False,
            notes="No OCR text available",
        )

    # Preserve original casing for prefix check
    prefix_idx = text.find("GOVERNMENT WARNING:")
    alt_prefix = re.search(r"government\s+warning\s*:", text, re.IGNORECASE)
    has_exact_prefix = prefix_idx >= 0
    has_any_prefix = has_exact_prefix or bool(alt_prefix)

    snippet = ""
    if has_exact_prefix:
        start = prefix_idx
        snippet = text[start : start + min(len(REQUIRED_WARNING_FULL) + 20, len(text) - start)]
    elif alt_prefix:
        snippet = text[alt_prefix.start() : alt_prefix.start() + 80]

    # Normalize for body comparison (whitespace + punctuation tolerant)
    def compact(s: str) -> str:
        return re.sub(r"\s+", " ", s.strip())

    body_start = prefix_idx + len(REQUIRED_WARNING_PREFIX) if has_exact_prefix else -1
    extracted_body = compact(text[body_start:]) if body_start >= 0 else ""
    expected_body = compact(REQUIRED_WARNING_BODY)
    text_exact = has_exact_prefix and (
        expected_body in extracted_body
        or _similarity(extracted_body[: len(expected_body) + 50], expected_body) >= 0.95
    )

    notes: list[str] = []
    if not has_any_prefix:
        notes.append("Government warning prefix not found")
    elif not has_exact_prefix:
        notes.append("Prefix found but not exactly uppercase 'GOVERNMENT WARNING:'")
    if has_exact_prefix and not text_exact:
        notes.append("Warning body text does not match required federal wording")

    return GovernmentWarningCheck(
        present=has_any_prefix,
        prefix_uppercase=has_exact_prefix,
        text_exact=text_exact,
        extracted_snippet=snippet.strip(),
        notes="; ".join(notes) if notes else "Government warning validated",
    )


def _field_status_from_match(
    score: float, *, partial_threshold: float = 0.75, pass_threshold: float = 0.92
) -> FieldStatus:
    if score >= pass_threshold:
        return FieldStatus.PASS
    if score >= partial_threshold:
        return FieldStatus.NEEDS_REVIEW
    return FieldStatus.FAIL


def compare_label_to_application(
    application: ApplicationData, extracted_text: str
) -> tuple[list[FieldCheck], list[Issue], GovernmentWarningCheck]:
    """Compare submitted application fields against OCR text."""
    field_checks: list[FieldCheck] = []
    issues: list[Issue] = []
    text_norm = normalize_text(extracted_text)
    text_brand_norm = normalize_brand_name(extracted_text)

    # Brand name
    submitted_brand = normalize_brand_name(application.brand_name)
    brand_in_text = submitted_brand in text_brand_norm if submitted_brand else False
    brand_score = 1.0 if brand_in_text else _similarity(submitted_brand, text_brand_norm)
    brand_status = FieldStatus.PASS if brand_in_text else _field_status_from_match(brand_score, pass_threshold=0.85)
    field_checks.append(
        FieldCheck(
            field="Brand Name",
            submitted_value=application.brand_name,
            extracted_value=application.brand_name if brand_in_text else "(not found exactly)",
            status=brand_status,
            confidence=brand_score,
            notes="Case-insensitive normalized match" if brand_in_text else "Brand not clearly found in label text",
        )
    )

    # Class/Type
    submitted_class = normalize_text(application.class_type)
    class_in_text = submitted_class in text_norm if submitted_class else False
    class_score = 1.0 if class_in_text else _similarity(submitted_class, text_norm)
    class_status = FieldStatus.PASS if class_in_text else _field_status_from_match(class_score, partial_threshold=0.6)
    field_checks.append(
        FieldCheck(
            field="Class/Type",
            submitted_value=application.class_type,
            extracted_value=application.class_type if class_in_text else "(partial or missing)",
            status=class_status,
            confidence=class_score,
            notes="Normalized match" if class_in_text else "Partial or missing class/type on label",
        )
    )

    # ABV
    submitted_abv = normalize_abv(application.alcohol_content)
    abv_candidates = extract_abv_candidates(extracted_text)
    abv_match = submitted_abv in abv_candidates if submitted_abv else False
    abv_extracted = abv_candidates[0] if abv_candidates else ""
    if submitted_abv and abv_candidates and not abv_match:
        # closest candidate
        abv_extracted = abv_candidates[0]
    abv_score = 1.0 if abv_match else (0.5 if abv_candidates else 0.0)
    abv_status = (
        FieldStatus.PASS
        if abv_match
        else (FieldStatus.NEEDS_REVIEW if abv_candidates else FieldStatus.FAIL)
    )
    field_checks.append(
        FieldCheck(
            field="Alcohol Content / ABV",
            submitted_value=application.alcohol_content,
            extracted_value=abv_extracted or "(not detected)",
            status=abv_status,
            confidence=abv_score,
            notes="Supports % ABV, Alc./Vol., and proof conversion" if abv_match else "ABV mismatch or not detected",
        )
    )

    # Net contents
    submitted_net = normalize_net_contents(application.net_contents)
    net_candidates = extract_net_content_candidates(extracted_text)
    net_match = submitted_net in net_candidates if submitted_net else False
    net_extracted = net_candidates[0] if net_candidates else ""
    net_score = 1.0 if net_match else (0.5 if net_candidates else 0.0)
    net_status = (
        FieldStatus.PASS
        if net_match
        else (FieldStatus.NEEDS_REVIEW if net_candidates else FieldStatus.FAIL)
    )
    display_net = f"{net_extracted} mL" if net_extracted else "(not detected)"
    field_checks.append(
        FieldCheck(
            field="Net Contents",
            submitted_value=application.net_contents,
            extracted_value=display_net,
            status=net_status,
            confidence=net_score,
            notes="Normalized volume match" if net_match else "Net contents mismatch or not detected",
        )
    )

    # Bottler/Producer
    submitted_bottler = normalize_text(application.bottler_producer)
    bottler_in_text = submitted_bottler in text_norm if submitted_bottler else False
    bottler_score = 1.0 if bottler_in_text else _similarity(submitted_bottler, text_norm)
    bottler_status = FieldStatus.PASS if bottler_in_text else _field_status_from_match(bottler_score, partial_threshold=0.55)
    field_checks.append(
        FieldCheck(
            field="Bottler/Producer Name and Address",
            submitted_value=application.bottler_producer,
            extracted_value="(see label text)" if bottler_in_text else "(partial or missing)",
            status=bottler_status,
            confidence=bottler_score,
            notes="Normalized spacing/punctuation match" if bottler_in_text else "Partial bottler/producer match",
        )
    )

    # Country of origin
    submitted_country = normalize_text(application.country_of_origin)
    country_in_text = submitted_country in text_norm if submitted_country else False
    country_score = 1.0 if country_in_text else _similarity(submitted_country, text_norm)
    country_status = FieldStatus.PASS if country_in_text else _field_status_from_match(country_score, pass_threshold=0.9)
    field_checks.append(
        FieldCheck(
            field="Country of Origin",
            submitted_value=application.country_of_origin,
            extracted_value=application.country_of_origin if country_in_text else "(not found)",
            status=country_status,
            confidence=country_score,
            notes="Exact or normalized match" if country_in_text else "Country of origin not found on label",
        )
    )

    # Government warning (strict)
    gov = validate_government_warning(extracted_text)
    gov_status = FieldStatus.PASS
    if not gov.present:
        gov_status = FieldStatus.FAIL
    elif not gov.prefix_uppercase or not gov.text_exact:
        gov_status = FieldStatus.FAIL if not gov.prefix_uppercase else FieldStatus.NEEDS_REVIEW

    field_checks.append(
        FieldCheck(
            field="Government Warning",
            submitted_value=REQUIRED_WARNING_PREFIX,
            extracted_value=gov.extracted_snippet or "(missing)",
            status=gov_status,
            confidence=1.0 if gov.text_exact and gov.prefix_uppercase else 0.2,
            notes=gov.notes,
        )
    )

    if not gov.present:
        issues.append(
            Issue(
                severity=IssueSeverity.CRITICAL,
                field="Government Warning",
                message="Required government warning not found on label",
            )
        )
    elif not gov.prefix_uppercase:
        issues.append(
            Issue(
                severity=IssueSeverity.HIGH,
                field="Government Warning",
                message="Required warning prefix was not found in uppercase",
            )
        )
    elif not gov.text_exact:
        issues.append(
            Issue(
                severity=IssueSeverity.HIGH,
                field="Government Warning",
                message="Government warning text does not exactly match required federal wording",
            )
        )

    for fc in field_checks:
        if fc.field == "Government Warning":
            continue
        if fc.status == FieldStatus.FAIL:
            issues.append(
                Issue(
                    severity=IssueSeverity.HIGH,
                    field=fc.field,
                    message=f"Clear mismatch or missing field: {fc.field}",
                )
            )
        elif fc.status == FieldStatus.NEEDS_REVIEW:
            issues.append(
                Issue(
                    severity=IssueSeverity.MEDIUM,
                    field=fc.field,
                    message=f"Uncertain or partial match for {fc.field} — manual review recommended",
                )
            )

    return field_checks, issues, gov


def aggregate_overall_status(
    field_checks: list[FieldCheck], issues: list[Issue]
) -> OverallStatus:
    """Derive overall PASS / NEEDS_REVIEW / FAIL."""
    if any(fc.status == FieldStatus.FAIL for fc in field_checks):
        return OverallStatus.FAIL
    if any(i.severity in (IssueSeverity.HIGH, IssueSeverity.CRITICAL) for i in issues):
        return OverallStatus.FAIL
    if any(fc.status == FieldStatus.NEEDS_REVIEW for fc in field_checks):
        return OverallStatus.NEEDS_REVIEW
    if any(i.severity == IssueSeverity.MEDIUM for i in issues):
        return OverallStatus.NEEDS_REVIEW
    return OverallStatus.PASS


def compute_confidence(field_checks: list[FieldCheck]) -> float:
    if not field_checks:
        return 0.0
    return sum(fc.confidence for fc in field_checks) / len(field_checks)
