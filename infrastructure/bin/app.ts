#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { getEnvironmentConfig, type TreasuryEnv } from "../config/environments";
import { ApiStack } from "../lib/api-stack";
import { LambdaStack } from "../lib/lambda-stack";
import { ObservabilityStack } from "../lib/observability-stack";
import { StorageStack } from "../lib/storage-stack";

const app = new cdk.App();
const envName = (app.node.tryGetContext("env") ?? process.env.CDK_ENV ?? "dev") as TreasuryEnv;
const config = getEnvironmentConfig(envName);

const awsEnv = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION ?? process.env.AWS_REGION ?? "us-east-1",
};

const storage = new StorageStack(app, `${config.stackName}-storage`, {
  env: awsEnv,
  config,
  description: `Treasury assessment ${envName} — StorageStack (S3 temp uploads)`,
});

const lambdas = new LambdaStack(app, `${config.stackName}-lambda`, {
  env: awsEnv,
  config,
  uploadBucket: storage.uploadBucket,
  description: `Treasury assessment ${envName} — LambdaStack (Python OCR + validation)`,
});

const api = new ApiStack(app, `${config.stackName}-api`, {
  env: awsEnv,
  config,
  healthFn: lambdas.healthFn,
  analyzeFn: lambdas.analyzeFn,
  batchFn: lambdas.batchFn,
  description: `Treasury assessment ${envName} — ApiStack (HTTP API Gateway)`,
});

new ObservabilityStack(app, `${config.stackName}-observability`, {
  env: awsEnv,
  config,
  functions: [
    { id: "Health", fn: lambdas.healthFn, logSuffix: "lambda-health" },
    { id: "Analyze", fn: lambdas.analyzeFn, logSuffix: "lambda-analyze" },
    { id: "Batch", fn: lambdas.batchFn, logSuffix: "lambda-batch" },
  ],
  description: `Treasury assessment ${envName} — ObservabilityStack (logs + alarms)`,
});

api.addDependency(lambdas);
lambdas.addDependency(storage);

app.synth();
