export type TreasuryEnv = "dev" | "uat" | "prod";

export interface EnvironmentConfig {
  envName: TreasuryEnv;
  stackName: string;
  resourcePrefix: string;
  corsOrigins: string[];
  logRetentionDays: number;
  uploadLifecycleDays: number;
}

/** HTTP API CORS — set explicit Vercel production URL in prod via CDK context / env override. */
const VERCEL_ORIGINS: Record<TreasuryEnv, string[]> = {
  dev: ["http://localhost:3000", "https://localhost:3000", "*"],
  uat: ["http://localhost:3000", "*"],
  prod: ["*"],
};

export function getEnvironmentConfig(envName: TreasuryEnv): EnvironmentConfig {
  const prefix = `${envName}-treasury-assessment`;
  return {
    envName,
    stackName: `${prefix}-v1`,
    resourcePrefix: prefix,
    corsOrigins: VERCEL_ORIGINS[envName],
    logRetentionDays: envName === "prod" ? 30 : 14,
    uploadLifecycleDays: 1,
  };
}

export function resourceName(env: EnvironmentConfig, domain: string, component: string): string {
  return `${env.resourcePrefix}-${domain}-${component}-v1`;
}
