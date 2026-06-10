# Deployment

## Overview

| Component | Platform | Trigger |
|-----------|----------|---------|
| Frontend | Vercel | Git push / PR previews |
| Backend | AWS CDK | GitHub Actions (`deploy-backend.yml`) |
| OCR | AWS Textract | Invoked by Lambda |

## First-time deployment order

1. **Deploy backend dev** — `cd infrastructure && npm run deploy:dev`
2. **Test API** — `curl https://{api-id}.execute-api.{region}.amazonaws.com/health`
3. **Configure Vercel** — set `NEXT_PUBLIC_API_URL` to API Gateway base URL
4. **Deploy frontend** — connect GitHub repo to Vercel (root: `frontend/`)
5. **End-to-end test** — upload sample label, verify results
6. **Deploy prod backend** — merge to `main`, GitHub Actions deploys prod stacks
7. **Update Vercel production env** — `NEXT_PUBLIC_API_URL` for prod API
8. **Submit URLs** — fill README submitted URLs section

## Backend CDK

```bash
cd infrastructure
npm install
npm run synth:dev    # validate templates
npm run deploy:dev   # deploy all stacks to dev
npm run deploy:uat
npm run deploy:prod
```

### Stacks deployed

- `dev-treasury-assessment-v1-storage`
- `dev-treasury-assessment-v1-lambda`
- `dev-treasury-assessment-v1-api`
- `dev-treasury-assessment-v1-observability`

### CDK outputs

- API Gateway base URL
- S3 upload bucket name
- Environment name

## GitHub Actions CI/CD

### `pr-checks.yml`

- Frontend lint + build + vitest
- CDK synth (dev/uat/prod)
- Python unit tests

### `deploy-backend.yml`

| Branch | Environment | AWS role secret |
|--------|-------------|-----------------|
| `develop` | dev | `AWS_ROLE_TO_ASSUME_DEV` |
| `uat` | uat | `AWS_ROLE_TO_ASSUME_UAT` |
| `main` | prod | `AWS_ROLE_TO_ASSUME_PROD` |

Uses **OIDC** — no long-lived access keys.

### Required GitHub configuration

**Secrets:**

- `AWS_ROLE_TO_ASSUME_DEV`
- `AWS_ROLE_TO_ASSUME_UAT`
- `AWS_ROLE_TO_ASSUME_PROD`

**Variables:**

- `AWS_REGION` (e.g. `us-east-1`)

## Vercel frontend

1. Import repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: Next.js.
4. Environment variables:

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `https://abc123.execute-api.us-east-1.amazonaws.com` |
| `NEXT_PUBLIC_USE_MOCK_API` | `false` |

PRs get preview deployments automatically. Production tracks `main`.

## Local development

```bash
# Frontend (mock API if NEXT_PUBLIC_API_URL unset)
cd frontend && npm install && npm run dev

# Backend tests
cd backend && pip install pytest boto3 && pytest

# CDK synth (Docker required for Lambda asset bundling)
cd infrastructure && npm install && npm run synth:dev
```
