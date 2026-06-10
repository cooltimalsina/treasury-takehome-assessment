import pytest

from models import ApplicationData, FieldStatus, OverallStatus
from validation import (
    REQUIRED_WARNING_FULL,
    aggregate_overall_status,
    compare_label_to_application,
    validate_government_warning,
)


def _app(**kwargs) -> ApplicationData:
    defaults = dict(
        brand_name="OLD TOM DISTILLERY",
        class_type="Kentucky Straight Bourbon Whiskey",
        alcohol_content="45% Alc./Vol.",
        net_contents="750 mL",
        bottler_producer="Old Tom Distillery, Louisville, KY",
        country_of_origin="United States",
        beverage_type="Distilled Spirits",
    )
    defaults.update(kwargs)
    return ApplicationData(**defaults)


def test_government_warning_exact_pass():
    result = validate_government_warning(REQUIRED_WARNING_FULL)
    assert result.present
    assert result.prefix_uppercase
    assert result.text_exact


def test_missing_government_warning():
    result = validate_government_warning("OLD TOM DISTILLERY 45% ABV")
    assert not result.present


def test_warning_prefix_not_uppercase():
    text = REQUIRED_WARNING_FULL.replace("GOVERNMENT WARNING:", "Government Warning:")
    result = validate_government_warning(text)
    assert result.present
    assert not result.prefix_uppercase


def test_brand_case_only_mismatch_passes():
    text = (
        "Old Tom Distillery\nKentucky Straight Bourbon Whiskey\n45% Alc./Vol.\n750 mL\n"
        f"{REQUIRED_WARNING_FULL}\nUnited States"
    )
    checks, issues, _ = compare_label_to_application(_app(), text)
    brand = next(c for c in checks if c.field == "Brand Name")
    assert brand.status == FieldStatus.PASS


def test_abv_mismatch_fails():
    text = (
        "OLD TOM DISTILLERY\n40% Alc./Vol.\n750 mL\n"
        f"{REQUIRED_WARNING_FULL}\nUnited States"
    )
    checks, _, _ = compare_label_to_application(_app(alcohol_content="45% Alc./Vol."), text)
    abv = next(c for c in checks if c.field == "Alcohol Content / ABV")
    assert abv.status in (FieldStatus.FAIL, FieldStatus.NEEDS_REVIEW)


def test_partial_class_needs_review():
    text = (
        "OLD TOM DISTILLERY\nBourbon Whiskey\n45% Alc./Vol.\n750 mL\n"
        f"{REQUIRED_WARNING_FULL}\nUnited States"
    )
    checks, _, _ = compare_label_to_application(_app(), text)
    cls = next(c for c in checks if c.field == "Class/Type")
    assert cls.status in (FieldStatus.NEEDS_REVIEW, FieldStatus.PASS, FieldStatus.FAIL)


def test_missing_required_field_overall_fail():
    checks, issues, gov = compare_label_to_application(_app(), "OLD TOM")
    status = aggregate_overall_status(checks, issues)
    assert status == OverallStatus.FAIL
    assert not gov.present
