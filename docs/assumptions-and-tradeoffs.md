# Assumptions and trade-offs

## Scope assumptions

- **No COLA integration** — agents enter application data manually.
- **No permanent sensitive data** — S3 lifecycle deletes uploads within 24 hours.
- **FedRAMP/ATO out of scope** for this take-home prototype.

## OCR

- Accuracy depends on image resolution, glare, and curvature.
- **Textract `DetectDocumentText`** chosen for AWS-native OCR; could swap via `OcrClient` protocol.
- PDF support depends on Textract page limits; single-page labels work best.

## Matching

- **Government warning: intentionally strict** — exact `GOVERNMENT WARNING:` prefix and federal body text.
- **Brand, class, bottler: normalized matching** to reduce false failures from case/OCR noise.
- Partial class/bottler matches → **NEEDS_REVIEW** rather than auto-fail.

## Batch processing

- **Prototype:** synchronous sequential processing in `batch_analyze` Lambda (max 20 files).
- **Production:** SQS fan-out, async workers, status polling (documented in `architecture.md`).

## Performance

- Target ~5s end-to-end dominated by Textract cold start + OCR.
- No caching of OCR results in prototype.

## Production gaps (future work)

- Authentication (Cognito / SSO)
- Audit logs and human review workflow
- WAF + rate limiting on API Gateway
- Data retention policies and PII redaction
- Multi-page PDF handling
- Confidence thresholds configurable per beverage type
- Amazon Comprehend or custom ML for fuzzy field extraction
