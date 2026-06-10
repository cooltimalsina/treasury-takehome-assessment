export type OverallStatus = "PASS" | "NEEDS_REVIEW" | "FAIL";
export type FieldStatus = "PASS" | "NEEDS_REVIEW" | "FAIL";
export type IssueSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type BeverageType = "Beer" | "Wine" | "Distilled Spirits" | "Other";

export interface ApplicationFormData {
  brandName: string;
  classType: string;
  alcoholContent: string;
  netContents: string;
  bottlerProducer: string;
  countryOfOrigin: string;
  beverageType: BeverageType;
}

export interface FieldCheck {
  field: string;
  submittedValue: string;
  extractedValue: string;
  status: FieldStatus;
  confidence: number;
  notes: string;
}

export interface Issue {
  severity: IssueSeverity;
  field: string;
  message: string;
}

export interface GovernmentWarningResult {
  present: boolean;
  prefixUppercase: boolean;
  textExact: boolean;
  extractedSnippet: string;
  notes: string;
}

export interface AnalysisResult {
  overallStatus: OverallStatus;
  confidence: number;
  processingTimeMs: number;
  extractedText: string;
  checks: FieldCheck[];
  issues: Issue[];
  governmentWarning?: GovernmentWarningResult;
  fileName?: string;
}

export interface BatchResultItem {
  fileName: string;
  overallStatus: OverallStatus;
  confidence: number;
  mainIssues: string[];
  result: AnalysisResult | null;
}

export interface BatchAnalysisResponse {
  summary: {
    total: number;
    pass: number;
    needsReview: number;
    fail: number;
  };
  results: BatchResultItem[];
}
