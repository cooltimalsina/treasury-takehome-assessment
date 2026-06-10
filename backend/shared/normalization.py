"""Text normalization helpers for label field matching."""
from __future__ import annotations

import re
import unicodedata

_CURLY_QUOTES = {
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
}


def normalize_text(value: str) -> str:
    """Lowercase, collapse whitespace, normalize unicode punctuation."""
    if not value:
        return ""
    text = value.strip()
    for src, dst in _CURLY_QUOTES.items():
        text = text.replace(src, dst)
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"\s+", " ", text)
    return text.lower()


def normalize_brand_name(value: str) -> str:
    """Brand names: ignore case, extra spaces, light punctuation."""
    text = normalize_text(value)
    text = re.sub(r"[^\w\s&'-]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_abv(value: str) -> str | None:
    """
    Normalize ABV to a float percentage string (e.g. '45.0').
    Supports % ABV, Alc./Vol., percent alcohol, and proof.
    """
    if not value:
        return None
    text = normalize_text(value)
    text = text.replace("alc./vol.", "abv").replace("alc/vol", "abv")
    text = text.replace("percent alcohol", "abv").replace("% abv", "abv")

    proof_match = re.search(r"(\d+(?:\.\d+)?)\s*proof", text)
    if proof_match:
        proof = float(proof_match.group(1))
        return f"{proof / 2:.1f}".rstrip("0").rstrip(".")

    pct_match = re.search(r"(\d+(?:\.\d+)?)\s*%", text)
    if pct_match:
        return f"{float(pct_match.group(1)):.1f}".rstrip("0").rstrip(".")

    abv_match = re.search(r"(\d+(?:\.\d+)?)\s*abv", text)
    if abv_match:
        return f"{float(abv_match.group(1)):.1f}".rstrip("0").rstrip(".")

    bare = re.search(r"^(\d+(?:\.\d+)?)$", text)
    if bare:
        return f"{float(bare.group(1)):.1f}".rstrip("0").rstrip(".")
    return None


def normalize_net_contents(value: str) -> str | None:
    """Normalize volume to milliliters as string."""
    if not value:
        return None
    text = normalize_text(value).replace("milliliters", "ml").replace("milliliter", "ml")
    text = text.replace("liters", "l").replace("liter", "l")

    ml_match = re.search(r"(\d+(?:\.\d+)?)\s*ml", text)
    if ml_match:
        ml = float(ml_match.group(1))
        return str(int(ml)) if ml == int(ml) else f"{ml:.1f}".rstrip("0").rstrip(".")

    liter_match = re.search(r"(\d+(?:\.\d+)?)\s*l(?:\b|$)", text)
    if liter_match:
        ml = float(liter_match.group(1)) * 1000
        return str(int(ml)) if ml == int(ml) else f"{ml:.1f}".rstrip("0").rstrip(".")

    fl_oz_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:fl\.?\s*oz|fluid ounce)", text)
    if fl_oz_match:
        ml = float(fl_oz_match.group(1)) * 29.5735
        return str(int(round(ml)))
    return None


def extract_abv_candidates(text: str) -> list[str]:
    """Find ABV-like tokens in OCR text."""
    candidates: list[str] = []
    patterns = [
        r"\d+(?:\.\d+)?\s*%\s*(?:alc\.?/?\s*vol\.?|abv|alcohol)",
        r"\d+(?:\.\d+)?\s*proof",
        r"\d+(?:\.\d+)?\s*percent\s+alcohol",
        r"\d+(?:\.\d+)?\s*%\s*abv",
    ]
    lowered = text.lower()
    for pattern in patterns:
        for match in re.finditer(pattern, lowered):
            normalized = normalize_abv(match.group(0))
            if normalized and normalized not in candidates:
                candidates.append(normalized)
    return candidates


def extract_net_content_candidates(text: str) -> list[str]:
    """Find net content volume tokens in OCR text."""
    candidates: list[str] = []
    patterns = [
        r"\d+(?:\.\d+)?\s*ml",
        r"\d+(?:\.\d+)?\s*l\b",
        r"\d+(?:\.\d+)?\s*fl\.?\s*oz",
        r"net\s+contents?\s*[:\-]?\s*\d+(?:\.\d+)?\s*(?:ml|l|fl\.?\s*oz)",
    ]
    lowered = text.lower()
    for pattern in patterns:
        for match in re.finditer(pattern, lowered):
            normalized = normalize_net_contents(match.group(0))
            if normalized and normalized not in candidates:
                candidates.append(normalized)
    return candidates
