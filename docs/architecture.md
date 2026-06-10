# Architecture

## Overview

```
┌─────────────┐     HTTPS      ┌──────────────────┐     invoke    ┌─────────────────┐
│   Vercel    │ ─────────────► │ API Gateway HTTP │ ────────────► │ Python Lambdas  │
│  Next.js UI │                │  /health         │               │ health          │
└─────────────┘                │  /analyze-label  │               │ analyze_label   │
                               │  /batch-analyze  │               │ batch_analyze   │
                               └────────┬─────────┘               └────────┬────────┘
                                        │                                  │
                                        │                                  ├──► AWS Textract
                                        │                                  ├──► S3 (temp uploads)
                                        │                                  └──► CloudWatch Logs
```

## Stack boundaries (< 400 resources each)

| Stack | Responsibility |
|-------|----------------|
| `{env}-treasury-assessment-v1-storage` | S3 temporary upload bucket, lifecycle expiration |
| `{env}-treasury-assessment-v1-lambda` | Python functions, IAM, Textract/S3 grants |
| `{env}-treasury-assessment-v1-api` | HTTP API Gateway, routes, CORS |
| `{env}-treasury-assessment-v1-observability` | CloudWatch alarms, log group references |

Stacks are deployed independently but wired via CDK cross-stack references (bucket → lambdas → API).

## Why Vercel for frontend

Fast global CDN, zero-config Next.js deployments, preview URLs per PR, and simple environment variable management for `NEXT_PUBLIC_API_URL`.

## Why AWS serverless for backend

Pay-per-use OCR workloads, no servers to patch, scales with agent usage spikes, and aligns with federal cloud adoption patterns.

## Why AWS Textract

Native AWS OCR with `DetectDocumentText`, strong printed-text extraction, and IAM-scoped access without third-party data sharing.

## Why Python for backend

Readable validation logic for compliance rules, strong text processing ecosystem, and concise Lambda handlers.

## Why CDK (TypeScript)

Reusable environment config, typed infrastructure, multi-stack layout under CloudFormation resource limits, and CI-friendly synth/deploy.

## Request flow (single label)

1. Agent enters application fields and uploads label image in Next.js UI.
2. Frontend POSTs JSON with base64 file to API Gateway `/analyze-label`.
3. Lambda validates input, optionally stores file in S3 (1-day lifecycle).
4. Textract extracts line text via `textract_client.py`.
5. `validation.py` compares normalized fields + strict government warning.
6. Structured JSON returned with PASS / NEEDS_REVIEW / FAIL.

## Security design

- S3 block public access, encryption at rest, auto-expire uploads.
- Least-privilege IAM: Textract only on analyze/batch Lambdas.
- No secrets in repository; GitHub OIDC for deploy roles.
- CORS configured per environment.
- Structured logs exclude file bytes and PII payloads.

## Scalability

- API Gateway + Lambda scale horizontally per request.
- Textract is the main latency/cost driver (~3–5s target).

## Batch — prototype vs production

**Prototype:** `POST /batch-analyze` loops sequentially in one Lambda (max 20 files).

**Production (documented):**

1. API accepts batch → writes manifest to S3 → enqueues SQS message per file.
2. Worker Lambdas process in parallel with reserved concurrency.
3. Results stored in DynamoDB or ephemeral cache with TTL.
4. Frontend polls `GET /batch/{id}/status` or uses WebSocket notifications.
