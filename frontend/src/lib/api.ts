import { mockAnalysisResult } from "@/lib/mock-api";
import type {
  AnalysisResult,
  ApplicationFormData,
  BatchAnalysisResponse,
} from "@/types/api";
import { fileToBase64 } from "@/lib/validation";

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
}

function useMock(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK_API === "true" || !apiBase();
}

export async function analyzeLabel(
  application: ApplicationFormData,
  file: File,
): Promise<AnalysisResult> {
  if (useMock()) {
    await delay(1200);
    return { ...mockAnalysisResult(application), fileName: file.name };
  }

  const fileBase64 = await fileToBase64(file);
  const res = await fetch(`${apiBase()}/analyze-label`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application,
      fileBase64,
      fileName: file.name,
      contentType: file.type || "image/jpeg",
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message ?? `Analysis failed (${res.status})`);
  }
  return res.json() as Promise<AnalysisResult>;
}

export async function batchAnalyze(
  application: ApplicationFormData,
  files: File[],
): Promise<BatchAnalysisResponse> {
  if (useMock()) {
    await delay(1500);
    const results = await Promise.all(
      files.map(async (f) => {
        const result = { ...mockAnalysisResult(application), fileName: f.name };
        return {
          fileName: f.name,
          overallStatus: result.overallStatus,
          confidence: result.confidence,
          mainIssues: result.issues.map((i) => i.message).slice(0, 2),
          result,
        };
      }),
    );
    return {
      summary: {
        total: results.length,
        pass: results.filter((r) => r.overallStatus === "PASS").length,
        needsReview: results.filter((r) => r.overallStatus === "NEEDS_REVIEW").length,
        fail: results.filter((r) => r.overallStatus === "FAIL").length,
      },
      results,
    };
  }

  const encoded = await Promise.all(
    files.map(async (f) => ({
      fileName: f.name,
      contentType: f.type || "image/jpeg",
      fileBase64: await fileToBase64(f),
    })),
  );

  const res = await fetch(`${apiBase()}/batch-analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ application, files: encoded }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message ?? `Batch analysis failed (${res.status})`);
  }
  return res.json() as Promise<BatchAnalysisResponse>;
}

export async function healthCheck(): Promise<boolean> {
  if (useMock()) return true;
  const res = await fetch(`${apiBase()}/health`);
  return res.ok;
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
