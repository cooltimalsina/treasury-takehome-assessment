import pytest

from normalization import (
    extract_abv_candidates,
    extract_net_content_candidates,
    normalize_abv,
    normalize_brand_name,
    normalize_net_contents,
    normalize_text,
)


def test_normalize_text_collapses_spaces_and_case():
    assert normalize_text("  Old   Tom  ") == "old tom"


def test_normalize_brand_name_curly_quotes():
    assert normalize_brand_name("Old Tom Distillery") == normalize_brand_name("OLD TOM DISTILLERY")


def test_normalize_abv_percent():
    assert normalize_abv("45% Alc./Vol.") == "45"
    assert normalize_abv("45% ABV") == "45"


def test_normalize_abv_proof_conversion():
    assert normalize_abv("90 Proof") == "45"


def test_extract_abv_candidates():
    text = "OLD TOM DISTILLERY 45% Alc./Vol. 750 mL"
    assert "45" in extract_abv_candidates(text)


def test_normalize_net_contents_ml():
    assert normalize_net_contents("750 mL") == "750"
    assert normalize_net_contents("750ml") == "750"


def test_normalize_net_contents_liters():
    assert normalize_net_contents("0.75 L") == "750"


def test_extract_net_content_candidates():
    text = "Net Contents: 750 mL"
    assert "750" in extract_net_content_candidates(text)
