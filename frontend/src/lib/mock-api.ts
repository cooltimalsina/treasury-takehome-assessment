import type { AnalysisResult, ApplicationFormData } from "@/types/api";

export function mockAnalysisResult(application: ApplicationFormData): AnalysisResult {
  return {
    overallStatus: "NEEDS_REVIEW",
    confidence: 0.88,
    processingTimeMs: 2800,
    extractedText: `${application.brandName}\n${application.classType}\n${application.alcoholContent}\n${application.netContents}`,
    checks: [
      {
        field: "Brand Name",
        submittedValue: application.brandName,
        extractedValue: application.brandName,
        status: "PASS",
        confidence: 0.98,
        notes: "Case-insensitive normalized match (mock)",
      },
      {
        field: "Government Warning",
        submittedValue: "GOVERNMENT WARNING:",
        extractedValue: "(mock — connect API for live OCR)",
        status: "NEEDS_REVIEW",
        confidence: 0.5,
        notes: "Mock mode active",
      },
    ],
    issues: [
      {
        severity: "LOW",
        field: "System",
        message: "Mock API mode — deploy backend and set NEXT_PUBLIC_API_URL",
      },
    ],
    governmentWarning: {
      present: true,
      prefixUppercase: true,
      textExact: false,
      extractedSnippet: "GOVERNMENT WARNING: (mock)",
      notes: "Mock data",
    },
  };
}
