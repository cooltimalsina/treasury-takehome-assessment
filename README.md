# AI-Powered Alcohol Label Verification App

Treasury / TTB take-home assessment — standalone prototype for compliance agents to verify alcohol label artwork against submitted application data.

## Problem statement

Agents need a fast, clear way to check whether label images match form values (brand, ABV, net contents, government warning, etc.) without COLA integration or permanent storage of sensitive images.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Frontend hosting | Vercel |
| API | Amazon API Gateway (HTTP API) |
| Compute | Python 3.12 Lambda |
| OCR | AWS Textract `DetectDocumentText` |
| Storage | S3 (temporary, lifecycle expiration) |
| Infrastructure | AWS CDK (TypeScript), multi-stack |
| CI/CD | GitHub Actions (OIDC → AWS) |

## Architecture summary

See [docs/architecture.md](docs/architecture.md) and [docs/stack-boundaries.md](docs/stack-boundaries.md).

## Monorepo layout

```
frontend/          Next.js UI
backend/           Python Lambdas + shared validation
infrastructure/    AWS CDK stacks
docs/              Architecture, deployment, trade-offs
samples/           Example payloads
.github/workflows/ CI/CD
```

## Local setup

### Prerequisites

- Node.js 20+
- Python 3.12+
- AWS CLI (for deploy)
- Docker (for CDK Lambda bundling)

### Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 — uses **mock API** when `NEXT_PUBLIC_API_URL` is unset.

### Backend tests

```bash
cd backend
pip install -r requirements.txt
pytest -q
```

### CDK

```bash
cd infrastructure
npm install
npm run synth:dev
npm run deploy:dev
```

## Environment variables

### Frontend (Vercel / `.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API Gateway base URL (no trailing slash) |
| `NEXT_PUBLIC_USE_MOCK_API` | `true` to force mock responses |

### Backend (Lambda — set by CDK)

| Variable | Description |
|----------|-------------|
| `ENVIRONMENT` | dev / uat / prod |
| `UPLOAD_BUCKET` | Temporary S3 bucket |
| `MAX_UPLOAD_BYTES` | Default 10485760 (10MB) |
| `TEXTRACT_MOCK` | `1` for local OCR stub |

### GitHub Actions

- `AWS_REGION`
- `AWS_ROLE_TO_ASSUME_DEV` / `_UAT` / `_PROD`

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service health |
| POST | `/analyze-label` | Single label analysis (JSON + base64 file) |
| POST | `/batch-analyze` | Batch analysis (sequential prototype) |

## Assumptions

- No COLA integration; manual application entry.
- No permanent label storage (S3 1-day lifecycle).
- Government warning validation is **strict**.
- Other fields use normalized matching.

## Trade-offs

See [docs/assumptions-and-tradeoffs.md](docs/assumptions-and-tradeoffs.md).

## Known limitations

- Batch limited to 20 files, processed synchronously.
- PDF multi-page labels not fully optimized.
- No authentication on API (prototype).
- Textract latency drives end-to-end time.

## Future improvements

- SQS async batch workers
- Cognito agent auth
- WAF + rate limits
- Human review queue
- Configurable confidence thresholds

## Submitted URLs

| Item | URL |
|------|-----|
| GitHub repository | _add your repo URL_ |
| Vercel application | _add Vercel URL_ |
| API Gateway (dev) | _add after deploy_ |

## License

Assessment prototype — not for production use without security review.
