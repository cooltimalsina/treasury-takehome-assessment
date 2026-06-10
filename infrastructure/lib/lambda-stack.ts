import * as cdk from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";
import type { EnvironmentConfig } from "./naming";
import { resourceName } from "./naming";
import { createPythonLambda } from "./python-lambda";

export interface LambdaStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
  uploadBucket: s3.IBucket;
}

export class LambdaStack extends cdk.Stack {
  public readonly healthFn: lambda.IFunction;
  public readonly analyzeFn: lambda.IFunction;
  public readonly batchFn: lambda.IFunction;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);
    const { config, uploadBucket } = props;

    const commonEnv = {
      ENVIRONMENT: config.envName,
      UPLOAD_BUCKET: uploadBucket.bucketName,
      MAX_UPLOAD_BYTES: "10485760",
    };

    this.healthFn = createPythonLambda(this, "HealthFn", {
      functionName: resourceName(config, "lambda", "health"),
      handlerModule: "health",
      entrySubpath: "health",
      environment: commonEnv,
      timeoutSeconds: 10,
      memorySize: 256,
    });

    this.analyzeFn = createPythonLambda(this, "AnalyzeFn", {
      functionName: resourceName(config, "lambda", "analyze"),
      handlerModule: "analyze_label",
      entrySubpath: "analyze_label",
      environment: commonEnv,
      timeoutSeconds: 60,
      memorySize: 1024,
    });

    this.batchFn = createPythonLambda(this, "BatchFn", {
      functionName: resourceName(config, "lambda", "batch"),
      handlerModule: "batch_analyze",
      entrySubpath: "batch_analyze",
      environment: commonEnv,
      timeoutSeconds: 120,
      memorySize: 1024,
    });

    for (const fn of [this.analyzeFn, this.batchFn]) {
      uploadBucket.grantReadWrite(fn);
      fn.addToRolePolicy(
        new iam.PolicyStatement({
          actions: ["textract:DetectDocumentText"],
          resources: ["*"],
        }),
      );
    }
  }
}
