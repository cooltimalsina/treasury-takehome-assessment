import * as cdk from "aws-cdk-lib";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import type { EnvironmentConfig } from "./naming";
import { resourceName } from "./naming";

export interface ApiStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
  healthFn: lambda.IFunction;
  analyzeFn: lambda.IFunction;
  batchFn: lambda.IFunction;
}

export class ApiStack extends cdk.Stack {
  public readonly httpApi: apigwv2.HttpApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);
    const { config, healthFn, analyzeFn, batchFn } = props;

    this.httpApi = new apigwv2.HttpApi(this, "LabelApi", {
      apiName: resourceName(config, "api", "label"),
      corsPreflight: {
        allowHeaders: ["Content-Type", "Authorization"],
        allowMethods: [apigwv2.CorsHttpMethod.GET, apigwv2.CorsHttpMethod.POST, apigwv2.CorsHttpMethod.OPTIONS],
        allowOrigins: config.corsOrigins,
        maxAge: cdk.Duration.hours(1),
      },
    });

    this.httpApi.addRoutes({
      path: "/health",
      methods: [apigwv2.HttpMethod.GET],
      integration: new integrations.HttpLambdaIntegration("HealthIntegration", healthFn),
    });

    this.httpApi.addRoutes({
      path: "/analyze-label",
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration("AnalyzeIntegration", analyzeFn),
    });

    this.httpApi.addRoutes({
      path: "/batch-analyze",
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration("BatchIntegration", batchFn),
    });

    new cdk.CfnOutput(this, "ApiBaseUrl", {
      value: this.httpApi.apiEndpoint,
      exportName: `${config.stackName}-api-url`,
    });

    new cdk.CfnOutput(this, "EnvironmentName", {
      value: config.envName,
    });
  }
}
