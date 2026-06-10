import * as fs from "node:fs";
import * as path from "node:path";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Duration } from "aws-cdk-lib";
import { Construct } from "constructs";

const REPO_ROOT = path.join(__dirname, "..", "..");

export interface PythonLambdaProps {
  functionName: string;
  handlerModule: string;
  entrySubpath: string;
  environment?: Record<string, string>;
  timeoutSeconds?: number;
  memorySize?: number;
}

export function createPythonLambda(
  scope: Construct,
  id: string,
  props: PythonLambdaProps,
): lambda.Function {
  return new lambda.Function(scope, id, {
    functionName: props.functionName,
    runtime: lambda.Runtime.PYTHON_3_12,
    handler: "handler.handler",
    timeout: Duration.seconds(props.timeoutSeconds ?? 30),
    memorySize: props.memorySize ?? 512,
    environment: props.environment,
    code: lambda.Code.fromAsset(path.join(REPO_ROOT, "backend"), {
      bundling: {
        image: lambda.Runtime.PYTHON_3_12.bundlingImage,
        command: [
          "bash",
          "-c",
          `cp -r functions/${props.entrySubpath}/* /asset-output/ && cp -r shared/* /asset-output/`,
        ],
        local: {
          tryBundle(outputDir: string): boolean {
            const backendRoot = path.join(REPO_ROOT, "backend");
            const fnDir = path.join(backendRoot, "functions", props.entrySubpath);
            const sharedDir = path.join(backendRoot, "shared");
            for (const name of fs.readdirSync(fnDir)) {
              fs.cpSync(path.join(fnDir, name), path.join(outputDir, name), { recursive: true });
            }
            fs.cpSync(sharedDir, path.join(outputDir, "shared"), { recursive: true });
            for (const name of fs.readdirSync(sharedDir)) {
              fs.cpSync(path.join(sharedDir, name), path.join(outputDir, name), { recursive: true });
            }
            return true;
          },
        },
      },
    }),
  });
}
