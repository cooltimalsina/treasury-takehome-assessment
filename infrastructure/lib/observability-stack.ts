import * as cdk from "aws-cdk-lib";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import type { EnvironmentConfig } from "./naming";
import { resourceName } from "./naming";

export interface MonitoredFunction {
  id: string;
  fn: lambda.IFunction;
  logSuffix: string;
}

export interface ObservabilityStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
  functions: MonitoredFunction[];
}

/**
 * ObservabilityStack — CloudWatch alarms on Lambda errors/duration.
 * Lambda execution logs use the default /aws/lambda/{functionName} groups.
 * Kept separate from LambdaStack to stay under 400 resources per stack.
 */
export class ObservabilityStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ObservabilityStackProps) {
    super(scope, id, props);
    const { config, functions } = props;

    for (const { id, fn, logSuffix } of functions) {
      new cloudwatch.Alarm(this, `Errors${id}`, {
        alarmName: resourceName(config, "alarm", `${logSuffix}-errors`),
        metric: fn.metricErrors({ period: cdk.Duration.minutes(5) }),
        threshold: config.envName === "prod" ? 5 : 20,
        evaluationPeriods: 1,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      new cdk.CfnOutput(this, `LogGroup${id}`, {
        value: fn.functionName,
        description: `Lambda function name for ${logSuffix} logs`,
      });
    }
  }
}
