# CDK stack boundaries

CloudFormation stacks are limited to **500 resources** (we target **< 400** for headroom). This project splits infrastructure by **domain** so each stack stays small and deployable independently.

## Stack map

| Stack ID | Domain | Key resources | Est. resources |
|----------|--------|---------------|----------------|
| `{env}-treasury-assessment-v1-storage` | Storage | 1 S3 bucket, lifecycle, encryption | ~5 |
| `{env}-treasury-assessment-v1-lambda` | Compute | 3 Lambda functions, IAM policies | ~15 |
| `{env}-treasury-assessment-v1-api` | API | HTTP API, 3 routes, integrations | ~10 |
| `{env}-treasury-assessment-v1-observability` | Monitoring | 3 error alarms, outputs | ~10 |

**Total per environment: ~40 resources** — well under 400.

## Naming convention

- **Stack name:** `{env}-treasury-assessment-v1-{domain}`
- **Resource name:** `{env}-treasury-assessment-{domain}-{component}-v1`

Examples:

- `dev-treasury-assessment-api-label-v1`
- `dev-treasury-assessment-s3-uploads-v1`
- `dev-treasury-assessment-lambda-analyze-v1`

## When to split further

Add nested or sibling stacks if you introduce:

- VPC + NAT (add `NetworkStack`)
- WAF + CloudFront (add `EdgeStack`)
- SQS batch workers (add `QueueStack` + `WorkerStack`)
- DynamoDB results store (add `DataStack`)

Each new domain should remain under 400 resources; use **nested stacks** if a single domain grows large (e.g. dozens of Lambdas).

## Dependencies

```
StorageStack → LambdaStack → ApiStack
                ↘ ObservabilityStack
```

`ApiStack` depends on Lambda ARNs. `LambdaStack` depends on S3 bucket for IAM grants.
